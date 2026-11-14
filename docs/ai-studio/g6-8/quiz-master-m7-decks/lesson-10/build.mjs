// Lesson 10 learning deck: "Can someone else use it without me?" (Hand It Over). Visual-first restyle, 14 Nov.
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 10. Learning only: no story, no activities, no people.
//   node lesson-10/build.mjs && node build-viewer.mjs lesson-10 && node shoot.mjs lesson-10
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  K, F2, ICON, kArrow, puzzle, puzzlePath, filePage,
  kSlide, kTitle, kEyebrow, kText, kLabel, fig, kNote, writeKidsDeck,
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
const TP = kNote("A teaching picture, not a real use.");
const assembled = row([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => `<div style="margin-left:${n === 1 ? 0 : -34}px">${puzzle(200, "done")}</div>`).join(""), "justify-content:center;flex:1");

// 1 · cover
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 10 of 10")}
<h1 style="font-family:${F2.head};font-size:104px;font-weight:800;line-height:1.02;color:${K.ink}">Can someone else use it without me?</h1>
${kText("Today Quiz Master is shipped, with an honest about, saved to your portfolio.", { size: 38 })}`, "gap:20px;flex:1")}
${row(`${puzzle(270, "today")}${ICON.folder(260)}`, "gap:8px")}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(10)}
`, `KEY: Today Quiz Master leaves your hands. A real person uses it without you, and you tell the truth about it.
SAY: Nine pieces are built and tested. Piece 10: shipped. The person you chose in Lesson 2 uses it. You watch.
TEACHER-ONLY: learning-only deck. The story, the person's name and the activities come in later passes. The person is REAL, chosen by the student in Lesson 2 (a parent, a sibling, or a school teacher who sets quizzes). The class teacher stands in only if that person can't attend, and says so. No new word today.`);

// 2 · today
add("today", { bg: K.sky, gap: 36 }, `
${kTitle("Today we will learn")}
${col(`
${numRow(ICON.eye(150), "Why you watch someone use it, and say nothing.")}
${numRow(ICON.wrench(150), "How to fix what you saw, not what you guessed.")}
${numRow(ICON.file(150), "How to write the honest about.")}
${numRow(ICON.calendar(150), "Why the real answer comes after a week.")}
`, "gap:32px;flex:1;justify-content:center")}
`, `KEY: Four things: watch without helping, fix what you saw, write the honest about, adoption is measured over time.
SAY: Read the four lines. Don't explain yet.
TEACHER-ONLY: lines map to key understandings 1, 2, 3-4, 5. Understanding 6 (the portfolio) is the end of the lesson. There is no new word today; "hand it over" is plain words.`);

// 3 · bridge
add("remember", { bg: K.cream, gap: 28 }, `
${kEyebrow("You carry in")}
${kTitle("Three things from the whole build")}
${picRow(`${fig(ICON.hammer(260), "Lesson 9", "A program that held when you tried to break it.", 520)}${fig(ICON.file(260), "Lesson 2", "The needs file: what your real person needs.", 520)}${fig(ICON.notebook(260), "Lesson 1", "The Mistake Log: every real mistake you kept.", 520)}`, "gap:24px")}
${cap("It held for you. Will it hold for them?", 44)}
`, `KEY: What carries in: the tested program (L9), the real person's needs (L2), the Mistake Log (L1).
ASK: Which of these three have you not touched since Lesson 2? (Probably the needs file.) Why does it matter that your person comes back now? (They decide if it is good.)
SAY: You tested it by attacking it. Attacks come from people who know how it works. Your person doesn't know.
TEACHER-ONLY: the whole ten-piece path is on the cover and on the "each part comes from the build" slide, where each part of the about is traced back to the lesson it came from. No people are drawn until the storyline pass.`);

// 4 · builder blind
add("builder-blind", { bg: K.sand, gap: 24 }, `
${kTitle("You know things they don't")}
${picRow(`${fig(ICON.laptop(300), "You know", "how it is built", 640)}${fig(ICON.question(300), "They know", "nothing about how you built it", 640)}`, "gap:48px")}
${cap("So it can work for you and still confuse them.", 46)}
${TP}
`, `KEY: If it works for you, it may not work for them. They don't know what you know.
SAY: You built every part, so nothing looks confusing to you. Your person sees it fresh.
WATCH FOR "if it works for me, it works for them": "They don't know what you know. Watch them."`);

// 5 · watch, don't help
add("dont-help", { bg: K.cream, gap: 24 }, `
${kTitle("Watch. Don't help.")}
${row(`${row(`${ICON.keyboardOff(300)}${ICON.eye(260)}`, "gap:16px")}
${col(`${kText("Hands off the keyboard.", { size: 50, color: K.ink, weight: 800 })}${kText("Don't explain. Don't point.", { size: 50, color: K.ink, weight: 800 })}${kText("Write down where they pause.", { size: 50, color: K.ink, weight: 800 })}`, "gap:36px;flex:1")}`, "gap:64px;flex:1")}
${kText("If you help, you can't see what is confusing.", { size: 42, color: K.body, weight: 700 })}
`, `KEY: Watching someone use it without helping shows problems you can't see as its builder.
SAY: This is hard. Your person gets stuck and you want to jump in. Don't. The moment they get stuck is the thing you came to see.
WATCH FOR "helping them is fine": "If you help, you can't see what's confusing."
HELP TAKEN AWAY (outline): the student doesn't touch the keyboard while the person uses it. Sentence starters only for the about.
TEACHER-ONLY: the use may happen on the call or at home with the student reporting back; that is not decided yet. Mixed today: asks live, tool steps recorded. Say "in this run".`);

// 6 · check: what do you do when they pause
add("check-pause", { bg: K.sky, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Your person stops and waits. You...")}
${row(`${col(`${opt("1", "Tell them what to do next.")}${opt("2", "Write down where they paused. Say nothing.")}${opt("3", "Tell yourself it's fine and move on.")}`, "gap:32px;flex:1")}${ICON.pause(280)}`, "gap:48px;flex:1")}
${reveal("✓ 2. Their pause is what you came to see.", K.green, 900)}
<div style="position:absolute;left:120px;top:990px">${TP}</div>
`, `KEY: Note the pause; don't fix it in the moment.
DO: Read the question. On "3, 2, 1", fingers. Then reveal.
ANSWER: 2.
WATCH FOR 1 (helping): "Helping is kind, but then you never see what was confusing. Write it down. Help after." WATCH FOR 3 (ignoring it): "A pause is a clue. Moving on hides it. Write it down."
SHOWS IT BY (outline): the person uses it unaided while the child watches and notes what went wrong.`);

// 7 · what to note
add("what-to-note", { bg: K.cream, gap: 24 }, `
${kTitle("What to write down")}
${picRow(`${fig(ICON.pause(260), "A pause", "they stopped and waited", 520)}${fig(ICON.cross(240), "A wrong move", "they did something you did not expect", 520)}${fig(ICON.question(260), "A question", "they asked what something means", 520)}`, "gap:24px")}
${cap("Write it down. Don't fix it yet.", 46)}
${TP}
`, `KEY: Three signals to note: a pause, a wrong move, a question. Note them; fix later.
SAY: Each of these is a gap between what you know and what they know.
ASK: Why wait to fix? (You might fix the wrong thing. Look at all of them, then choose.)`);

// 8 · fix what you saw
add("fix-what-saw", { bg: K.sand, gap: 24 }, `
${kTitle("Fix what you saw")}
${picRow(`${col(`${ICON.eye(280)}${tag("You saw", ALONE)}${cap("They got stuck at the start.", 40)}`, "gap:12px;align-items:center;width:800px")}${col(`${ICON.thought(280)}${tag("You guessed", K.muted)}${cap("The questions might be too hard.", 40)}`, "gap:12px;align-items:center;width:800px")}`, "gap:24px")}
${cap("Fix the first one. The guess can wait.", 46)}
${kNote("A teaching picture: your real notes come from the real use.")}
`, `KEY: Fix what you saw, not what you assumed.
SAY: Your notes are facts from your person. Your worries are guesses. Facts first. Pick one thing to fix today.
TEACHER-ONLY: TEACHING PICTURE. The real thing the person got stuck on comes from the real use; do not pre-decide it. SHOWS IT BY (outline): fixes one thing.`);

// 9 · check: which fix
add("check-fix", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Which one do you fix first?")}
${row(`${col(`${opt("1", "Everything you can think of.")}${opt("2", "The thing they got stuck on.")}${opt("3", "The thing you worried about before.")}`, "gap:32px;flex:1")}${ICON.wrench(280)}`, "gap:48px;flex:1")}
${reveal("✓ 2. You saw it happen.", K.green, 900)}
`, `KEY: Start with the problem you watched happen.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 3 (a guess): "Your worry is a guess. They showed you the real problem." WATCH FOR 1: "If you change everything you can't tell what helped" (Lesson 4).`);

// 10 · the honest about (the file the student writes, drawn as the file)
add("the-about", { bg: K.sky, pad: "96px 120px 100px", gap: 20 }, `
${kEyebrow("Handing it over")}
${kTitle("The honest about: four parts")}
${filePage({ left: 120, top: 270, w: 1680, h: 700, name: "about", size: 66, lines: [
  { label: "It does:", text: "Quiz Master writes ..." },
  { label: "It won't:", text: "It never ..." },
  { label: "It still gets wrong:", text: "Sometimes it gets ... wrong." },
  { label: "If it breaks:", text: "If a question looks wrong, don't send it. Check the book and tell me." },
] })}
`, `KEY: An honest about has four parts: what it does, what it won't do, what it still gets wrong, what to do when it breaks. It is written for the person who uses it.
SAY: The "about" is a short note for your person. You write it. These starters help; you finish each one in your own words. Your person is not a coder, so write what THEY should do, not what you would do in the code.
HELP TAKEN AWAY (outline): sentence starters only for the about. The child doesn't touch the keyboard while the person uses it.
TEACHER-ONLY: the last line is a full sample written for the user (no trace, no code). The other starters are a layout; the exact sentence starters are written in the examples/story pass. The about is drawn as the file the student writes. "Handover" never appears on screen.`);

// 11 · where each part comes from (the whole path)
const mapRow = (icon, part, lessons, text) => row(`<div style="width:170px;display:flex;justify-content:center;flex:none">${icon}</div><div style="width:520px;flex:none">${kLabel(part, { size: 44 }).replace("text-align:center", "text-align:left")}</div><p style="font-family:${F2.head};font-size:36px;font-weight:800;color:${K.coral};width:300px;flex:none">${lessons}</p>${kText(text, { size: 38, color: K.body, weight: 700 })}`, "gap:28px");
add("about-from-path", { bg: K.cream, gap: 28 }, `
${kTitle("Each part comes from the build")}
${col(`
${mapRow(ICON.chain(150), "It does", "Lessons 3 to 7", "The checked quiz from your notes.")}
${mapRow(ICON.noEntry(150), "It won't", "Lessons 2 and 8", "The needs file's won't-do list, held.")}
${mapRow(ICON.notebook(150), "It still gets wrong", "Lessons 1 and 9", "Your Mistake Log and any break.")}
${mapRow(ICON.trace(150), "If it breaks", "Lessons 6 and 8", "What the trace taught you, said simply.")}
`, "gap:32px;flex:1;justify-content:center")}
`, `KEY: Nothing in the about is new. Every part comes from something you already built.
SAY: Look at where each part comes from. The "does" comes from the program you built across Lessons 3 to 7. The "won't" comes from your needs file (2) and the safe list (8). The "still gets wrong" comes from your Mistake Log (1) and the break test (9). "If it breaks" comes from what the trace (6) and the person's OK (8) taught you. The about itself never says "trace": it tells your person what to do, in their words.
ASK: Which lesson gave you the most to write down? (Usually Lesson 1: the Mistake Log.)
TEACHER-ONLY: this is where the ten-piece arc lands; each earlier lesson contributed one line of the about. The trace is RECORDED today, so "what the trace shows" is a recorded run for now.`);

// 12 · honest = trustworthy
add("honest-trust", { bg: K.sand, gap: 24 }, `
${kTitle("Say what it gets wrong")}
${picRow(`${col(`${ICON.sure(260)}${kText(`"It never gets anything wrong."`, { size: 44, color: K.ink, weight: 800, align: "center" })}${kText("✗ Then they never know when to check.", { size: 38, color: K.red, weight: 800, align: "center" })}`, "gap:14px;align-items:center;width:780px")}${col(`${ICON.file(260)}${kText(`"It sometimes gets a fact wrong. Check it against the book."`, { size: 44, color: K.ink, weight: 800, align: "center" })}${kText("✓ Now you know how to use it.", { size: 38, color: K.green, weight: 800, align: "center" })}`, "gap:14px;align-items:center;width:780px")}`, "gap:48px")}
`, `KEY: Admitting what it gets wrong makes it more trustworthy, not less.
SAY: Your person trusts a program that tells the truth about itself. A program that claims to be perfect is a program they can't rely on, because they can't know when to check.
WATCH FOR "hide the mistakes so it looks good": "Known mistakes, said out loud, are why people can trust it."
TEACHER-ONLY: "can be wrong" is proven (replies vary and a wrong reply raises no error: Lesson 1). Which facts it gets wrong, and how often, is NOT claimed; the student's own Mistake Log supplies the real ones.`);

// 13 · check: which about
add("check-about", { bg: K.sky, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Which about would you trust most?")}
${row(`${col(`${opt("1", "One that only lists what it does.")}${opt("2", "One that says it never makes mistakes.")}${opt("3", "One that lists mistakes and what to do.")}`, "gap:32px;flex:1")}${ICON.file(280)}`, "gap:48px;flex:1")}
${reveal("✓ 3. It tells you where to be careful.", K.green, 900)}
`, `KEY: The most trustworthy about names its mistakes and what to do.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 3.
WATCH FOR 1 (what it does only): "That leaves out where to be careful." WATCH FOR 2 (never wrong): "Nothing never makes mistakes. That sentence is how you lose trust."
SHOWS IT BY (outline): writes the honest about (does, won't do, known mistakes from the Mistake Log, what to do when it breaks).`);

// 14 · portfolio
add("portfolio", { bg: K.cream, gap: 24 }, `
${kTitle("Saved to your portfolio")}
${picRow(`${fig(ICON.laptop(250), "Quiz Master", "your program", 400)}${kText("+", { size: 90, color: K.muted })}${fig(ICON.file(250), "its honest about", "", 400)}${kArrow(80, K.muted)}${ICON.folder(330)}`, "gap:12px")}
${cap("It is yours, and it is complete on its own.", 46)}
`, `KEY: The finished program is the student's own portfolio project, complete on its own today.
SAY: This is yours to keep. You can show anyone: here is what I built, and here is the truth about it. It doesn't need anything else to be finished.
TEACHER-ONLY: the portfolio entry is product work NOT yet built (outline, "Product work these lessons depend on"): durable, child-owned, readable by the teacher. Don't promise how it looks or where it lives until it exists.`);

// 15 · after a week
add("week-later", { bg: K.sand, gap: 24 }, `
${kTitle("Proven after a week, not today")}
${picRow(`${col(`${ICON.laptop(230)}${tag("Today", ALONE)}${cap("They used it once, and it worked.", 38)}`, "gap:12px;align-items:center;width:600px")}${kArrow(90, K.muted)}${col(`${ICON.calendar(260)}${tag("In a week", NEEDS)}${cap("Do they still use it? Did it save time?", 38)}`, "gap:12px;align-items:center;width:700px")}`, "gap:24px")}
${cap("One good use is not proof. Time is the test.", 44)}
`, `KEY: Adoption is measured over time. One good use doesn't prove it saves time every week.
SAY: A week later you ask your person: did you use it again? Did it save you time? That answer is the real result. It comes back at the start of Module 8, Lesson 1.
WATCH FOR "done when it's built": "Done when someone uses it. Proven when they keep using it."
STRETCH (outline): decide what you will ask the person after a week.
TEACHER-ONLY: the week-later report is NOT needed for the portfolio entry to be complete; collecting it at Module 8 Lesson 1 is product work not yet built.`);

// 16 · check: proven?
add("check-proven", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("Your person liked it today. Is it proven?")}
${row(`${col(`${opt("1", "Yes, they said they liked it.")}${opt("2", "Not yet. See if they use it for a week.")}${opt("3", "Yes, it passed every break attempt.")}`, "gap:32px;flex:1")}${ICON.quiz(280, false)}`, "gap:48px;flex:1")}
${reveal("✓ 2. Proven is when they keep using it.", K.green, 900)}
`, `KEY: Liking it once, or passing tests, is not proof that it saves time.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "Liking it today is one day. We want a week." WATCH FOR 3: "Break tests show it is safe. They don't show anyone wants it."`);

// 17 · learned
add("learned", { bg: K.sky, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(ICON.eye(130), "I watched my person use it without helping and fixed what went wrong.")}
${said(ICON.file(130), "Here's what it does, what it won't do, and what it still gets wrong.")}
${said(ICON.calendar(130), "I'll know if it really saves time after they've used it for a week.")}`, "gap:40px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 10 is in", { size: 36, color: K.coral })}${kText("shipped, and saved", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:380px")}`, "gap:48px;flex:1")}
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each.
SHOWS IT BY (outline): they watched the person use it unaided and noted what went wrong; fixed one thing; wrote the honest about; saved Quiz Master to the portfolio. Says: "I watched them use it without helping. Here's what it does, what it won't do and what it still gets wrong."
STRETCH: decide what you will ask the person after a week.`);

// 18 · next: Module 8
add("next", { bg: K.cream, gap: 24 }, `
${kEyebrow("Next · Module 8")}
${kTitle("AI Inside Your Product")}
${kText("Quiz Master becomes a quiz game with an AI feature, and a test.", { size: 40 })}
${assembled}
${kText("Your person's week-later report opens Module 8, Lesson 1.", { size: 40, color: K.ink, weight: 700 })}
${puzzlePath(10)}
`, `KEY: Quiz Master is shipped and it is yours. Module 8 builds on it, and the week-later report is where it begins.
SAY: You built Quiz Master in ten pieces. It is done and saved. Module 8 turns it into a quiz game with an AI feature, and starts with what your person says after a week.
TEACHER-ONLY: Module 8 is "AI Inside Your Product" (outline). Collecting the week-later report in Module 8 Lesson 1 is product work not yet built. This is the last lesson of Module 7; the portfolio entry stands complete without the report.`);

writeKidsDeck(here, "Can Someone Else Use It Without Me?", S, {
  s1: { description: "Opening, and what we carry in.", start: "cover" },
  s2: { description: "Watch someone use it without helping, then fix what you saw.", start: "builder-blind" },
  s3: { description: "The honest about: does, won't do, still gets wrong, if it breaks.", start: "the-about" },
  s4: { description: "Saved to the portfolio; proven only after a week.", start: "portfolio" },
  s5: { description: "What we learned, and what comes next.", start: "learned" },
});
