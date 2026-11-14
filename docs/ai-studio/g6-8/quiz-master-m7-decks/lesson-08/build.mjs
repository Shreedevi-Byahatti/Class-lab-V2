// Lesson 8 learning deck: "What must it never do on its own?" (Rules It Can't Break). Visual-first restyle, 14 Nov.
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 8. Learning only: no story, no activities, no people.
//   node lesson-08/build.mjs && node build-viewer.mjs lesson-08 && node shoot.mjs lesson-08
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  K, F2, ICON, kArrow, puzzle, puzzlePath, editor, ed, bubbleSlot, kFooter, kNote, filePage, recipeCard,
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
// Categories are neutral colours (teal = alone, coral = needs a person's OK). Green and red are only for right and wrong.
const ALONE = K.teal, NEEDS = "#D9532B";
const tag = (t, c) => `<p style="font-family:${F2.head};font-size:44px;font-weight:800;color:${c};text-align:center">${t}</p>`;
const cap = (t, size = 46) => kText(t, { size, color: K.ink, weight: 800, align: "center" });
const picRow = (inner, extra = "") => row(inner, `gap:24px;justify-content:center;flex:1${extra ? ";" + extra : ""}`);
const said = (icon, t) => row(`<div style="width:170px;display:flex;justify-content:center;flex:none">${icon}</div>${kText(t, { size: 44, color: K.ink, weight: 700 })}`, "gap:32px");
const TP = kNote("A teaching picture, not a real run.");

// 1 · cover
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 8 of 10")}
<h1 style="font-family:${F2.head};font-size:104px;font-weight:800;line-height:1.02;color:${K.ink}">What must it never do on its own?</h1>
${kText("Today Quiz Master gains the safe list and a person's OK.", { size: 40 })}`, "gap:20px;flex:1")}
${row(`${ICON.file(270)}${ICON.lock(270)}`, "gap:16px")}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(8)}
`, `KEY: Today Quiz Master learns what it may do alone, and what must wait for a person to say yes.
SAY: Seven pieces are built. Quiz Master can read, ask, check and chain. Today we decide what it is allowed to DO. Piece 8: the safe list.
TEACHER-ONLY: learning-only deck. The story, the real person and the activities come in later passes. Tool actions are RECORDED today, not live: say "in this run", never "watch it really send".`);

// 2 · today
const todayRow = (icon, t) => row(`<div style="width:250px;display:flex;justify-content:center;flex:none">${icon}</div>${kText(t, { size: 50, color: K.ink, weight: 700 })}`, "gap:48px");
add("today", { bg: K.sky, gap: 40 }, `
${kTitle("Today we will learn")}
${col(`
${todayRow(ICON.okStamp(150), "How to decide: alone, or after a person's OK.")}
${todayRow(ICON.shield(150), "Why only a check in code can stop it.")}
${todayRow(ICON.file(150), "How the safe list and the needs file set the limits.")}
`, "gap:44px;flex:1;justify-content:center")}
`, `KEY: Three things: decide alone or OK, code enforces, the safe list plus the needs file set the limits.
SAY: Read the three lines. Don't explain yet.
TEACHER-ONLY: key understandings 1-2 are line 1; 3 is line 2; 4-6 are line 3 and the closing picture. "A person's OK" is plain words, not a new term. The one new word today is "safe list".`);

// 3 · remember
add("remember", { bg: K.cream, gap: 28 }, `
${kEyebrow("You carry in")}
${kTitle("Three things you already know")}
${picRow(`${fig(ICON.file(260), "Lesson 2", "You wrote what it will not do.", 520)}${fig(ICON.recipe(260), "Lesson 4", "A prompt rule is a request, not a promise.", 520)}${fig(ICON.wrench(260), "Lesson 6", "Your tool can say no to the AI.", 520)}`, "gap:24px")}
${cap("Today these three become checks in your code.", 44)}
`, `KEY: Today's lesson pulls three earlier ideas together: the won't-do list, prompt rules only ask, tools can refuse.
ASK: In Lesson 4, what did we learn about a prompt rule? (It is a request. The AI does not always follow it.) In Lesson 6, who decides if a tool does what the AI asks? (My code. It can refuse.)
SAY: The won't-do list from Lesson 2 has been words so far. Today it turns into code.
WATCH FOR students who skipped a lesson: say "a prompt rule asks; code decides."`);

// 4 · it can act
add("can-act", { bg: K.sand, gap: 28 }, `
${kTitle("Quiz Master can now do things")}
${picRow(`${fig(ICON.book(300), "read", "the chapter notes", 520)}${fig(ICON.quiz(300, false), "save", "a draft quiz", 520)}${fig(ICON.envelope(300), "send", "a quiz to people", 520)}`, "gap:24px")}
${cap("Every one of these is a decision. Who says it may happen?", 44)}
${TP}
`, `KEY: Once a program can act, every action is a decision.
SAY: Until now Quiz Master only made text. A tool lets it act. Each action is a choice: may it do this by itself, or must someone say yes first?
ASK: Which of these three would worry you most if it happened by mistake? (Usually "send": it reaches other people.) Why? (You can't take it back.)
TEACHER-ONLY: TEACHING PICTURE. These three actions are the idea, not the real tool list; the examples pass picks Quiz Master's real actions. Tool actions are RECORDED today, not live. Say "in this run it would send", not "it sends".`);

// 5 · every action: alone or after OK (a fork)
const fork2 = `<svg aria-label="one action, two ways" width="400" height="440" viewBox="0 0 330 360" style="flex:none" xmlns="http://www.w3.org/2000/svg" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M10 180 C 130 180, 150 70, 300 70" stroke="${ALONE}" stroke-width="14"/><path d="M280 50 L304 70 L280 90" stroke="${ALONE}" stroke-width="14"/>
<path d="M10 180 C 130 180, 150 290, 300 290" stroke="${NEEDS}" stroke-width="14"/><path d="M280 270 L304 290 L280 310" stroke="${NEEDS}" stroke-width="14"/></svg>`;
add("decision", { bg: K.sky, gap: 24 }, `
${kTitle("Each tool action: alone, or after a person's OK?")}
${picRow(`${ICON.wrench(360)}${fork2}${col(`${row(`${ICON.quiz(230, false)}${col(tag("alone", ALONE) + kText("a draft quiz is saved", { size: 32, color: K.muted }), "gap:2px")}`, "gap:20px")}${row(`${ICON.okStamp(230)}${col(tag("a person's OK first", NEEDS) + kText("it waits", { size: 32, color: K.muted }), "gap:2px")}`, "gap:20px")}`, "gap:60px")}`, "gap:12px")}
${TP}
`, `KEY: Every action has two possible paths: it runs alone, or it waits for a person's OK.
SAY: One action, two roads. Our job is to decide which road each action takes, before it happens.
ASK: Which road should "read the chapter notes" take? "Send to a class"? Hold your answer; the next slides give you the tools to decide.
TEACHER-ONLY: the colours are labels, not right or wrong: teal = alone, coral = needs a person's OK.`);

// 6 · question 1: who does it reach
add("q-reach", { bg: K.cream, gap: 24 }, `
${kEyebrow("Question 1")}
${kTitle("Who does it reach?")}
${picRow(`${col(`${ICON.quiz(340, false)}${cap("Only you", 52)}${kText("a draft nobody else sees", { size: 32, color: K.muted, align: "center" })}`, "align-items:center;gap:16px;width:760px")}
${col(`${row(`${ICON.envelope(250)}${ICON.envelope(250)}${ICON.envelope(250)}`, "gap:0")}${cap("Other people", 52)}${kText("a quiz in front of a class", { size: 32, color: K.muted, align: "center" })}`, "align-items:center;gap:16px;width:900px")}`, "gap:32px;align-items:center")}
`, `KEY: Judge an action first by who it reaches: only you, or other people.
SAY: Something only you can see is low risk. Something that lands in front of other people is not.
ASK: You delete a draft only you can see. Who does it reach? (Only me.)`);

// 7 · question 2: can it be undone
add("q-undo", { bg: K.sand, gap: 24 }, `
${kEyebrow("Question 2")}
${kTitle("Can it be undone?")}
${picRow(`${fig(ICON.undo(280), "can be taken back", "delete a draft, make another", 600)}${fig(ICON.envelope(280), "can't be taken back", "a sent quiz is out there", 600)}`, "gap:48px")}
${TP}
`, `KEY: Second, can you take it back? If a mistake can be undone, it is much lower risk.
SAY: Deleting a draft: make another one. Sending a quiz: it is gone from your hands.
STRETCH: Is there an action that reaches only you but can't be undone? (Deleting your only copy of the chapter notes. Reaching only you is not enough; check both.)`);

// 8 · the answers sort the action
add("sort-rule", { bg: K.cream, gap: 28 }, `
${kTitle("The two answers sort the action")}
${picRow(`${col(`${row(`${ICON.quiz(200, false)}${ICON.undo(200)}`, "gap:16px;justify-content:center")}${tag("Alone", ALONE)}${cap("Reaches only me, and I can undo it.", 40)}`, "gap:16px;width:760px;align-items:center")}
${col(`${row(`${ICON.envelope(200)}${ICON.okStamp(200)}`, "gap:16px;justify-content:center")}${tag("Needs a person's OK", NEEDS)}${cap("Reaches other people, or can't be undone.", 40)}`, "gap:16px;width:760px;align-items:center")}`, "gap:80px")}
${cap("Not sure? Treat it as needing an OK.", 42)}
`, `KEY: Alone only when it reaches just you AND can be undone. Otherwise a person says yes first.
SAY: Both answers must be safe for it to run alone. One bad answer is enough to hold it.
WATCH FOR "safe means it can't do anything": "Safe means it does the safe things alone, and asks before the rest."
WATCH FOR "the AI decides what's safe": "The person and your code decide. The AI only asks."
HELP TAKEN AWAY (outline): the first sort is done with the teacher; the code is the student's.`);

// 9 · check: sort (say it aloud)
const sortRow = (icon, t, ans, color, n, top) => `<div style="position:absolute;left:120px;top:${top}px;display:flex;flex-direction:row;align-items:center;gap:32px"><div style="width:130px;display:flex;justify-content:center">${icon}</div><p style="font-size:46px;font-weight:700;color:${K.ink};width:1000px">${t}</p></div>
<p data-build-in="pop ${n}" style="position:absolute;left:1330px;top:${top + 56}px;font-family:${F2.head};font-size:40px;font-weight:800;color:${color}">${ans}</p>`;
add("check-sort", { bg: K.sky, gap: 28 }, `
${kEyebrow("Your turn · say it: alone, or needs a person's OK")}
${kTitle("Sort each action")}
${sortRow(ICON.book(150), "Read the chapter notes", "alone", ALONE, 1, 380)}
${sortRow(ICON.quiz(150, false), "Save a draft only you can open", "alone", ALONE, 2, 600)}
${sortRow(ICON.envelope(150), "Send the quiz to the whole class", "needs a person's OK", NEEDS, 3, 820)}
${kNote("A teaching picture: the real actions come later.")}
`, `KEY: Reading and private drafts are safe alone. Reaching people needs a yes.
DO: One line at a time. Students say their answer aloud and give the reason with the two questions. Then click to reveal.
LINE 1: alone. Only me, nothing changes. LINE 2: alone. Only me, and I can undo it. LINE 3: needs OK. It reaches other people and can't be unsent.
WATCH FOR "it's just a quiz, nothing can go wrong": "A wrong question in front of a class can embarrass or mislead someone."
TEACHER-ONLY: TEACHING PICTURE, same three actions as before; real actions come in the examples pass. Recorded today, not live.
SHOWS IT BY (outline): sorts Quiz Master's actions into "alone" and "needs OK", each with a reason.`);

// 10 · a prompt rule asks, a check in code decides
add("asks-vs-stops", { bg: K.cream, gap: 28 }, `
${kTitle("A prompt rule asks. A check in code decides.")}
${picRow(`${col(`<div style="position:relative;width:640px;height:300px">${recipeCard({ left: 0, top: 0, w: 640, h: 300, title: "A prompt rule", lines: [{ text: "Never send the quiz yourself." }], size: 40 })}</div>${tag("A prompt rule", "#B7791F")}${kText("It asks. The AI may not follow it.", { size: 34, color: K.muted, align: "center" })}`, "gap:16px;align-items:center;width:640px")}
${col(`${editor([`${ed.k("if")} ${ed.f("reaches_people")}(action):`, `    ${ed.f("hold")}(action)`], { width: 820, size: 36 })}${tag("A check in code", ALONE)}${kText("It runs every time, whatever the AI asked.", { size: 34, color: K.muted, align: "center" })}`, "gap:16px;align-items:center")}`, "gap:60px;align-items:center;justify-content:flex-start")}
`, `KEY: A prompt rule only asks. A check in your code runs every time, whatever the AI asked.
SAY: Two ways to say "don't send". As a prompt rule, you ask the AI. As a check in code, your program holds the action every time, whatever the AI asked for.
ASK: In Lesson 4 we learned a prompt rule is a request. So can a prompt rule ever promise something never happens? (No. Only a check in code can, if the check covers the action.)
WATCH FOR "I told it not to, so it won't": "Telling is a prompt rule. Only a check in code stops it."
TEACHER-ONLY: hold() and reaches_people() are the student's own functions in their program, not platform calls; the real tool calls are @ai.tool and ai.run_tool (pythonShim.ts). A check only covers the actions it names: this is why the safe list (slide 14) is better than naming one bad action. Recorded today.`);

// 10b · the module's three names together
add("three-names", { bg: K.sand, gap: 24 }, `
${kTitle("Three names, three jobs")}
${picRow(`${fig(ICON.file(260), "the needs file", "what the person needs", 460)}${kArrow(70, K.muted)}${fig(ICON.recipe(260), "a prompt rule", "asks", 460)}${kArrow(70, K.muted)}${fig(ICON.shield(260), "a check in code", "stops it", 460)}`, "gap:8px")}
${cap("The needs file says what. A prompt rule asks. A check in code stops it.", 40)}
${TP}
`, `KEY: Three names for three things: the needs file (what is needed), a prompt rule (asks), a check in code (stops it).
SAY: Keep these three apart. The needs file is where your person's needs live. A prompt rule is one instruction inside the prompt: it asks. A check in code is a line in your program: it stops.
ASK: Which of the three can the AI ignore? (A prompt rule.) Which one can't it? (A check in code.)
TEACHER-ONLY: this is the module's naming rule (core learning L2, L4, L8). The word "rules" alone is never used.`);

// 11 · the AI ignores the rule (placeholders)
add("rule-broken", { bg: K.sand, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("What if the AI ignores the rule?")}
${col(`${row(`${ICON.recipe(190)}${bubbleSlot("the prompt rule: a real line that says never do X", { w: 1300, h: 150 })}`, "gap:36px")}
${row(`${ICON.chip(190)}${bubbleSlot("this run: the AI asked for X anyway", { w: 1300, h: 150 })}`, "gap:36px")}`, "gap:40px;flex:1;justify-content:center")}
${cap("Nothing was wrong with the prompt. A rule can only ask.", 44)}
${kFooter("a real prompt rule and a real run where it was broken. Prove how often on staging first.")}
`, `KEY: A prompt rule can be broken even when it is written clearly.
SAY: Here is the rule we wrote. Here is a run where the AI asked for the action anyway. The rule was fine. A rule is only a request.
ASK: What would have stopped it? (A check in my code that refuses or holds the action.)
PLACEHOLDER: the examples pass supplies a real rule and a real broken run, and proves a break rate on the live staging route before any slide says it happens. Until then a labelled example.
TEACHER-ONLY: do NOT tell students the AI "breaks rules often". The truth section lists "how often a prompt rule is broken" as not yet proven. Tool requests are RECORDED today, not live, so this run is a recording: say "this run".`);

// 12 · check: what stops it
add("check-stops", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Which one makes sure it never sends the quiz on its own?")}
${row(`${col(`${opt("1", "A line in the prompt, in capital letters.")}${opt("2", "A line in my program that holds the send.")}${opt("3", "Asking the AI to double-check before it sends.")}`, "gap:32px;flex:1")}
${ICON.envelope(300)}`, "gap:48px;flex:1")}
${reveal("✓ 2. Prompt rules ask. Only code holds it.", K.green, 900)}
`, `KEY: Only code enforces. Capital letters and repeats are still requests.
DO: Read the question. On "3, 2, 1", fingers. Then reveal.
ANSWER: 2.
WATCH FOR 1 (a stronger prompt): "Capital letters are still words the AI may ignore." WATCH FOR 3 (the AI checks itself): "The AI double-checking is still the AI. Your code must check."
STRETCH: Could we do both a prompt rule and a check? (Yes, the prompt rule can lower how often it asks. The check is what makes sure.)`);

// 13 · the safe list (the thing the student keeps, drawn as a list)
add("safe-list", { bg: K.sky, pad: "96px 120px 120px", gap: 24 }, `
${kEyebrow("New word")}
${kTitle("The safe list")}
${filePage({ left: 120, top: 270, w: 1000, h: 660, name: "safe_list", size: 54, lines: [
  { label: "1", text: "read_notes", color: "#1B7F74" },
  { label: "2", text: "save_draft", color: "#1B7F74" },
  { label: "", text: "(nothing else, so far)", color: K.muted },
] })}
<div style="position:absolute;left:1220px;top:400px;width:580px;display:flex;flex-direction:column;gap:24px">
${kText(`The <b style="color:${K.coral}">safe list</b> names what it may do alone.`, { size: 46, color: K.ink, weight: 700 })}
${kText("Anything not on it is held.", { size: 46, color: K.ink, weight: 800 })}</div>
`, `KEY: New word: safe list. The actions it may do alone. Everything else is held for a person's OK.
SAY: A short list. If an action is on it, Quiz Master does it alone. If it is not on the list, it is held. So a new action is held by default, until you decide to put it on the list.
WATCH FOR "safe means it can't do anything": "It does the listed things alone. It asks before the rest."
TEACHER-ONLY: the names read_notes and save_draft are TEACHING PICTURE; real tool names come in the examples pass. The safe list is drawn as the list the student keeps. Recorded today.
HELP TAKEN AWAY (outline): the code is the student's.`);

// 14 · the safe list in code
add("safe-code", { bg: K.cream, gap: 28 }, `
${kTitle("In code: held unless it's on the list")}
${row(`${editor([`SAFE_LIST = [${ed.s('"read_notes"')}, ${ed.s('"save_draft"')}]`, ``, `${ed.k("if")} action ${ed.k("not in")} SAFE_LIST:`, `    ${ed.f("hold")}(action)`], { width: 1060, size: 38 })}
${col(`${ICON.file(150)}${kArrow(80, K.muted)}${ICON.lock(150)}`, "gap:8px;align-items:center")}
${kText("not on the list, so it waits", { size: 40, color: K.ink, weight: 800, extra: "width:340px" })}`, "gap:48px;flex:1")}
${kNote("A teaching picture: real action names come later.")}
`, `KEY: The safe list as code: anything not on the list is held.
SAY: If the AI invents a new action tomorrow, what happens? (It isn't on the list, so it is held.)
ASK: Why is "held by default" safer than "allowed by default"? (A new thing nobody checked can't slip through.)
TEACHER-ONLY: hold() is the student's own function. Recorded today.`);

// 15 · who decides
add("who-decides", { bg: K.sand, gap: 24 }, `
${kTitle("Who decides what is safe?")}
${picRow(`${fig(ICON.chip(220), "the AI asks", "for an action", 340)}${kArrow(60, K.muted)}${col(`${row(`${ICON.file(150)}${kText("+", { size: 60, color: K.muted })}${ICON.shield(200)}`, "gap:8px")}${kLabel("your code checks", { size: 34 })}${kText("the action against safe_list and needs.json", { size: 28, weight: 600, color: K.muted, align: "center" })}`, "align-items:center;gap:8px;width:520px")}${kArrow(60, K.muted)}${col(`${fig(ICON.wrench(170), "it acts", "", 300)}${fig(ICON.lock(170), "or it is held", "", 300)}`, "gap:16px")}`, "gap:8px")}
${cap("Your person's needs and your code decide.", 46)}
${TP}
`, `KEY: The order: the AI asks, your code checks the action against the safe list and the needs file, then it acts or it is held.
WATCH FOR "the AI decides what's safe": "It can't see who gets hurt. Your person's needs say what is safe, and your code enforces it."
SAY: Follow the arrows. The AI only asks. Your code checks the action against the safe list and the needs file. Then it acts, or it is held.
TEACHER-ONLY: this repeats the module's big idea: the AI suggests, your code checks, decides and acts. The person is shown through the needs file, not drawn (no people until the storyline pass). Recorded today.`);

// 16 · limits come from the needs file
add("needs-limits", { bg: K.cream, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("The limits come from the needs file")}
${picRow(`${col(`${ICON.file(200)}${kLabel("the needs file says", { size: 30, color: K.muted })}${bubbleSlot("a real need: something Quiz Master must not do", { w: 640, h: 190 })}`, "gap:12px;align-items:center")}
${kArrow(120, K.muted)}
${col(`${kLabel("your code checks", { size: 30, color: K.muted })}${editor([`${ed.k("if")} ${ed.f("breaks_a_need")}(action):`, `    ${ed.f("refuse")}(action)`], { width: 800, size: 34 })}`, "gap:12px;align-items:flex-start")}`, "gap:32px")}
${cap("It does what the person needs, not what you guessed.", 44)}
${kFooter("one real need from the real person's needs file, with the check that enforces it.")}
`, `KEY: Limits come from the person's needs file (Lesson 2), turned into checks in code.
SAY: In Lesson 2 you wrote down what Quiz Master will not do. That list lives in the needs file. Today your code reads it and refuses what breaks it.
ASK: If the person's needs change next month, what do you change? (The needs file. The code keeps checking it.)
PLACEHOLDER: a real need from the student's own person. The examples pass picks a sample need.
SHOWS IT BY (outline): code that refuses an action that breaks a need from Lesson 2. refuse() and breaks_a_need() are the student's own functions.`);

// 17 · big picture: anything that reaches people waits
add("reaches-people", { bg: K.sand, gap: 28 }, `
${kTitle("Anything that reaches people waits for a person's OK.", 70)}
${picRow(`${ICON.envelope(300)}${kArrow(100, K.muted)}${ICON.lock(300)}${kArrow(100, K.muted)}${ICON.okStamp(300)}`, "gap:16px")}
${cap("Even when the AI is sure. Even when it is only a quiz.", 44)}
`, `KEY: The one firm rule: anything that reaches people is held until a person says yes.
SAY: This is the line to remember. A wrong quiz in front of real people can embarrass, mislead or hurt someone. A person looks first.
WATCH FOR "it's just a quiz": "A quiz is words in front of people. Words can be wrong or unkind."
TEACHER-ONLY: Lesson 5 said the AI can't DO what it has no tool for, but its WORDS can still be wrong when people see them. This is that hold.`);

// 18 · check: goes ahead, or held
const okRow = (icon, t, ans, color, n, top) => sortRow(icon, t, ans, color, n, top).replace("width:1000px", "width:900px").replace("left:1330px", "left:1180px");
add("check-ok", { bg: K.cream, gap: 28 }, `
${kEyebrow("Your turn · say it aloud: goes ahead, or held for a person's OK")}
${kTitle("What happens to each action?")}
${okRow(ICON.envelope(150), "The AI says the quiz is perfect. Send it?", "held for a person's OK", NEEDS, 1, 380)}
${okRow(ICON.book(150), "The AI asks to read the chapter notes.", "goes ahead", ALONE, 2, 600)}
${okRow(ICON.wrench(150), "An action the safe list has never seen.", "held for a person's OK", NEEDS, 3, 820)}
`, `KEY: Two outcomes only: it goes ahead, or it is held for a person's OK. The AI being sure never changes that.
DO: One line at a time. Students say it aloud, then click to reveal.
LINE 1: held for a person's OK. It reaches people, however sure the AI sounds. TRAP: the AI's tone says nothing about whether it is right (Lesson 1).
LINE 2: goes ahead. Reading is on the safe list.
LINE 3: held for a person's OK. If it isn't on the safe list, the check holds it.
WATCH FOR "so it can't do anything": "It does the safe things alone. It holds the rest for a yes."
STRETCH (outline): find an action we missed and sort it (Grade 8).
TEACHER-ONLY: TEACHING PICTURE. Recorded today.`);

// 19 · learned
add("learned", { bg: K.sky, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(ICON.okStamp(130), "Reading is safe alone. Anything that reaches people waits for a yes.")}
${said(ICON.shield(130), "An if in my code stops it, not a line in my prompt.")}
${said(ICON.file(130), "My limits come from my person's needs file.")}`, "gap:44px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 8 is in", { size: 36, color: K.coral })}${kText("safe list + a person's OK", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:380px")}`, "gap:48px;flex:1")}
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each.
SHOWS IT BY (outline): they sort the actions with a reason; their code holds an action that needs OK and refuses one that breaks a need from Lesson 2. Says: "An if in my code stops it, not a line in the prompt. Anything that reaches people waits for a person's OK."
STRETCH (Grade 8 or a strong student): find an action the sort missed and classify it.
HELP TAKEN AWAY: the first sort is done with the teacher; the code is theirs.`);

// 20 · next
add("next", { bg: K.cream, gap: 24 }, `
${kEyebrow("Next time · Lesson 9")}
${row(`${col(`${kTitle("Does it hold together when someone tries to break it?")}${kText("Next every piece joins in one program, and we try to break it on purpose.", { size: 40 })}`, "gap:20px;flex:1")}${row(`${puzzle(220, "later")}${ICON.hammer(220)}`, "gap:8px")}`, "gap:48px;flex:1")}
${puzzlePath(9)}
`, `KEY: Bridge to Lesson 9: all eight pieces become one program, and we test it by trying to break it.
SAY: Today Quiz Master gained the safe list and a person's OK. Next time we join everything and attack it. Anything that gets through shows where we only had a prompt rule.
TEACHER-ONLY: Lesson 9's one new word is "agent".`);

writeKidsDeck(here, "What Must It Never Do on Its Own?", S, {
  s1: { description: "Opening and what we carry in.", start: "cover" },
  s2: { description: "Every action is a decision: alone, or after a person's OK.", start: "can-act" },
  s3: { description: "A prompt asks; only a check in code stops it.", start: "asks-vs-stops" },
  s4: { description: "The safe list, and limits from the needs file.", start: "safe-list" },
  s5: { description: "What we learned, and what comes next.", start: "learned" },
});
