// Lesson 10 learning deck: "Can someone else use it without me?" (Hand It Over).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 10. Learning only: no story, no activities.
//   node lesson-10/build.mjs && node build-viewer.mjs lesson-10 && node shoot.mjs lesson-10
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { slide, eyebrow, h1, h2, p, placeholder, footer, pathStrip, writeDeck, C, FONT } from "../lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: slide(id, opts, inner, notes) });

const opt = (n, t) => `<div style="display:flex;flex-direction:row;gap:32px;align-items:baseline"><p style="font-family:${FONT.head};font-size:52px;font-weight:700;color:${C.accent};width:56px;flex:none">${n}</p>${p(t, { size: 48, color: C.ink, weight: 600 })}</div>`;
const quote = (t) => p(`💬 ${t}`, { size: 46, color: C.ink, weight: 600 });
const line = (label, col, text, lw = 360) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:46px;font-weight:700;color:${col};width:${lw}px;flex:none">${label}</p>${p(text, { size: 46, color: C.ink, weight: 600 })}</div>`;
const numLine = (n, t) => `<div style="display:flex;flex-direction:row;gap:40px;align-items:baseline"><p style="font-family:${FONT.head};font-size:64px;font-weight:700;color:${C.accent};width:60px;flex:none">${n}</p>${p(t, { size: 52, color: C.ink, weight: 600 })}</div>`;
const mapRow = (part, lessons, text) => `<div style="display:flex;flex-direction:row;gap:36px;align-items:baseline"><p style="font-family:${FONT.head};font-size:42px;font-weight:700;color:${C.ink};width:420px;flex:none">${part}</p><p style="font-size:38px;font-weight:700;color:${C.accent};width:230px;flex:none">${lessons}</p>${p(text, { size: 38, color: C.body })}</div>`;

// 1 · cover
add("cover", { bg: C.bgB, gap: 28 }, `
<div style="flex:1"></div>
${eyebrow("Module 7 · Build an AI Agent · Lesson 10 of 10")}
${h1("Can someone else use it without me?", 112)}
${p("Today Quiz Master is shipped, with an honest about, saved to your portfolio.", { size: 40 })}
<div style="flex:1"></div>
${p("The ten pieces of Quiz Master", { size: 30, weight: 700, color: C.muted })}
${pathStrip(10, { size: 30 })}
`, `KEY: Today Quiz Master leaves your hands. A real person uses it without you, and you tell the truth about it.
SAY: Nine pieces are built and tested. Piece 10: shipped. The person you chose in Lesson 2 uses it. You watch.
TEACHER-ONLY: learning-only deck. The story, the person's name and the activities come in later passes. The person is REAL, chosen by the student in Lesson 2 (a parent, a sibling, or a school teacher who sets quizzes). The class teacher stands in only if that person can't attend, and says so. No new word today.`);

// 2 · today
add("today", { bg: C.bgA, gap: 48 }, `
${h2("Today we will learn")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${numLine("1", "Why you watch someone use it, and say nothing.")}
${numLine("2", "How to fix what you saw, not what you guessed.")}
${numLine("3", "How to write the honest about.")}
${numLine("4", "Why the real answer comes after a week.")}
</div>
`, `KEY: Four things: watch without helping, fix what you saw, write the honest about, adoption is measured over time.
SAY: Read the four lines. Don't explain yet.
TEACHER-ONLY: lines map to key understandings 1, 2, 3-4, 5. Understanding 6 (the portfolio) is the end of the lesson. There is no new word today; "hand it over" is plain words.`);

// 3 · bridge
add("remember", { bg: C.bgB, gap: 36 }, `
${eyebrow("You carry in")}
${h2("Three things from the whole build")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${line("Lesson 9", C.accent, "A program that held when you tried to break it.", 260)}
${line("Lesson 2", C.accent, "A real person, who decides what good means.", 260)}
${line("Lesson 1", C.accent, "The Mistake Log: every real mistake you kept.", 260)}
</div>
${p("It held for you. Will it hold for them?", { size: 44, color: C.ink, weight: 600 })}
`, `KEY: What carries in: the tested program (L9), the real person (L2), the Mistake Log (L1).
ASK: Which of these three have you not touched since Lesson 2? (Probably the person.) Why does it matter that they come back now? (They decide if it is good.)
SAY: You tested it by attacking it. Attacks come from people who know how it works. Your person doesn't know.
TEACHER-ONLY: the whole ten-piece path is on the cover and on slide 11, where each part of the about is traced back to the lesson it came from.`);

// 4 · builder blind
add("builder-blind", { bg: C.bgA, gap: 44 }, `
${h2("You know things they don't", 80)}
<div style="display:flex;flex-direction:column;gap:44px;flex:1;justify-content:center">
${line("You know", C.good, "Which button to press, and what to type.", 300)}
${line("They know", C.good, "Nothing about how you built it.", 300)}
</div>
${p("So it can work for you and still confuse them.", { size: 46, color: C.ink, weight: 600 })}
`, `KEY: If it works for you, it may not work for them. They don't know what you know.
SAY: You built every part, so nothing looks confusing to you. Your person sees it fresh.
WATCH FOR "if it works for me, it works for them": "They don't know what you know. Watch them."`);

// 5 · watch, don't help
add("dont-help", { bg: C.bgB, gap: 40 }, `
${h2("Watch. Don't help.", 88)}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${numLine("1", "Hands off the keyboard.")}
${numLine("2", "Don't explain. Don't point.")}
${numLine("3", "Write down where they pause.")}
</div>
${p("If you help, you can't see what is confusing.", { size: 44, color: C.ink, weight: 600 })}
`, `KEY: Watching someone use it without helping shows problems you can't see as its builder.
SAY: This is hard. Your person gets stuck and you want to jump in. Don't. The moment they get stuck is the thing you came to see.
WATCH FOR "helping them is fine": "If you help, you can't see what's confusing."
HELP TAKEN AWAY (outline): the student doesn't touch the keyboard while the person uses it. Sentence starters only for the about.
TEACHER-ONLY: the use may happen on the call or at home with the student reporting back; that is not decided yet. Mixed today: asks live, tool steps recorded. Say "in this run".`);

// 6 · check: what do you do when they pause
add("check-pause", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Your person pauses at a screen. You...", 68)}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Tell them which button to press.")}
${opt("2", "Write down where they paused. Say nothing.")}
${opt("3", "Take the keyboard and show them.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. Their pause is what you came to see.</p>
`, `KEY: Note the pause; don't fix it in the moment.
DO: Read the question. On "3, 2, 1", fingers. Then reveal.
ANSWER: 2.
WATCH FOR 1 or 3: "Helping is kind, but then you never see what was confusing. Write it down. Help after."
SHOWS IT BY (outline): the person uses it unaided while the child watches and notes what went wrong.`);

// 7 · what to note
add("what-to-note", { bg: C.bgB, gap: 40 }, `
${h2("What to write down", 80)}
<div style="display:flex;flex-direction:column;gap:44px;flex:1;justify-content:center">
${line("A pause", C.accent, "They stopped and looked around.", 360)}
${line("A wrong move", C.accent, "They pressed something you didn't expect.", 360)}
${line("A question", C.accent, "They asked what something means.", 360)}
</div>
${p("Write it down. Don't fix it yet.", { size: 44, color: C.ink, weight: 600 })}
`, `KEY: Three signals to note: a pause, a wrong move, a question. Note them; fix later.
SAY: Each of these is a gap between what you know and what they know.
ASK: Why wait to fix? (You might fix the wrong thing. Look at all of them, then choose.)`);

// 8 · fix what you saw
add("fix-what-saw", { bg: C.bgA, gap: 40 }, `
${h2("Fix what you saw", 88)}
<div style="display:flex;flex-direction:column;gap:44px;flex:1;justify-content:center">
${line("You saw", C.good, "They got stuck on the first screen.", 300)}
${line("You guessed", C.muted, "The questions might be too hard.", 300)}
</div>
${p("Fix the first one. The guess can wait.", { size: 46, color: C.ink, weight: 600 })}
${p("a teaching picture: your real notes come from the real use", { size: 26, color: C.muted })}
`, `KEY: Fix what you saw, not what you assumed.
SAY: Your notes are facts from your person. Your worries are guesses. Facts first. Pick one thing to fix today.
TEACHER-ONLY: TEACHING PICTURE. The real thing the person got stuck on comes from the real use; do not pre-decide it. SHOWS IT BY (outline): fixes one thing.`);

// 9 · check: which fix
add("check-fix", { bg: C.bgB, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Which one do you fix first?", 72)}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Everything you can think of.")}
${opt("2", "The thing they got stuck on.")}
${opt("3", "The thing you worried about before.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. You saw it happen.</p>
`, `KEY: Start with the problem you watched happen.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 3 (a guess): "Your worry is a guess. They showed you the real problem." WATCH FOR 1: "If you change everything you can't tell what helped" (Lesson 4).`);

// 10 · the about: four parts
add("the-about", { bg: C.bgA, gap: 40 }, `
${eyebrow("Handing it over")}
${h2("The honest about: four parts", 72)}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${line("It does", C.accent, "Quiz Master writes ...", 360)}
${line("It won't", C.accent, "It will never ...", 360)}
${line("It still gets wrong", C.accent, "Sometimes it makes ...", 360)}
${line("If it breaks", C.accent, "Then you can ...", 360)}
</div>
`, `KEY: An honest about has four parts: what it does, what it won't do, what it still gets wrong, what to do when it breaks.
SAY: The "about" is a short note for your person. You write it. These starters help; you finish each one in your own words.
HELP TAKEN AWAY (outline): sentence starters only for the about. The child doesn't touch the keyboard while the person uses it.
TEACHER-ONLY: the starters here are a layout; the exact sentence starters are written in the examples/story pass. "Handover" never appears on screen.`);

// 11 · where each part comes from (the whole path)
add("about-from-path", { bg: C.bgB, gap: 32 }, `
${h2("Each part comes from the build", 72)}
<div style="display:flex;flex-direction:column;gap:44px;flex:1;justify-content:center">
${mapRow("It does", "Lessons 3 to 7", "The shaped, checked quiz from your chapter notes.")}
${mapRow("It won't", "Lessons 2 and 8", "The needs file's won't-do list, held by the safe list.")}
${mapRow("It still gets wrong", "Lessons 1 and 9", "Your Mistake Log, and any break that got through.")}
${mapRow("If it breaks", "Lessons 6 and 8", "What the trace shows, and what waits for a person's OK.")}
</div>
`, `KEY: Nothing in the about is new. Every part comes from something you already built.
SAY: Look at where each part comes from. The "does" comes from the program you built across Lessons 3 to 7. The "won't" comes from your needs file (2) and the safe list (8). The "still gets wrong" comes from your Mistake Log (1) and the break test (9). "If it breaks" comes from the trace (6) and the person's OK (8).
ASK: Which lesson gave you the most to write down? (Usually Lesson 1: the Mistake Log.)
TEACHER-ONLY: this is where the ten-piece arc lands; each earlier lesson contributed one line of the about. The trace is RECORDED today, so "what the trace shows" is a recorded run for now.`);

// 12 · honest = trustworthy
add("honest-trust", { bg: C.bgA, gap: 44 }, `
${h2("Say what it gets wrong", 88)}
<div style="display:flex;flex-direction:column;gap:56px;flex:1;justify-content:center">
<div>${p(`"It never gets anything wrong."`, { size: 52, color: C.ink, weight: 600 })}${p("✗ Nobody believes it.", { size: 40, color: C.bad, weight: 700 })}</div>
<div>${p(`"It sometimes gets a fact wrong. Check it against the book."`, { size: 52, color: C.ink, weight: 600 })}${p("✓ Now you know how to use it.", { size: 40, color: C.good, weight: 700 })}</div>
</div>
`, `KEY: Admitting what it gets wrong makes it more trustworthy, not less.
SAY: Your person trusts a program that tells the truth about itself. A program that claims to be perfect is a program they can't rely on, because they can't know when to check.
WATCH FOR "hide the mistakes so it looks good": "Known mistakes, said out loud, are why people can trust it."
TEACHER-ONLY: "can be wrong" is proven (replies vary and a wrong reply raises no error: Lesson 1). Which facts it gets wrong, and how often, is NOT claimed; the student's own Mistake Log supplies the real ones.`);

// 13 · check: which about
add("check-about", { bg: C.bgB, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Which about would you trust most?", 72)}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "One that lists no mistakes at all.")}
${opt("2", "One that lists mistakes and what to do.")}
${opt("3", "One that is short and says it is great.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. It tells you where to be careful.</p>
`, `KEY: The most trustworthy about names its mistakes and what to do.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1 or 3: "A list with no mistakes means they weren't looked for. Great is not a fact."
SHOWS IT BY (outline): writes the honest about (does, won't do, known mistakes from the Mistake Log, what to do when it breaks).`);

// 14 · portfolio
add("portfolio", { bg: C.bgA, gap: 40 }, `
${h2("Saved to your portfolio", 88)}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${numLine("1", "Your Quiz Master program.")}
${numLine("2", "Its honest about.")}
</div>
${p("It is yours, and it is complete on its own.", { size: 46, color: C.ink, weight: 600 })}
`, `KEY: The finished program is the student's own portfolio project, complete on its own today.
SAY: This is yours to keep. You can show anyone: here is what I built, and here is the truth about it. It doesn't need anything else to be finished.
TEACHER-ONLY: the portfolio entry is product work NOT yet built (outline, "Product work these lessons depend on"): durable, child-owned, readable by the teacher. Don't promise how it looks or where it lives until it exists.`);

// 15 · after a week
add("week-later", { bg: C.bgB, gap: 40 }, `
${h2("Proven after a week, not today", 80)}
<div style="display:flex;flex-direction:column;gap:48px;flex:1;justify-content:center">
${line("Today", C.good, "They used it once, and it worked.", 300)}
${line("In a week", C.accent, "Do they still use it? Did it save time?", 300)}
</div>
${p("One good use is not proof. Time is the test.", { size: 44, color: C.ink, weight: 600 })}
`, `KEY: Adoption is measured over time. One good use doesn't prove it saves time every week.
SAY: A week later you ask your person: did you use it again? Did it save you time? That answer is the real result. It comes back at the start of Module 8, Lesson 1, if you continue.
WATCH FOR "done when it's built": "Done when someone uses it. Proven when they keep using it."
STRETCH (outline): decide what you will ask the person after a week.
TEACHER-ONLY: the week-later report is NOT needed for the portfolio entry to be complete; collecting it at Module 8 Lesson 1 is product work not yet built.`);

// 16 · check: proven?
add("check-proven", { bg: C.bgA, gap: 36 }, `
${eyebrow("Check · hold up 1, 2 or 3 fingers")}
${h2("Your person liked it today. Is it proven?", 68)}
<div style="display:flex;flex-direction:column;gap:36px;flex:1;justify-content:center">
${opt("1", "Yes, they said they liked it.")}
${opt("2", "Not yet. See if they use it for a week.")}
${opt("3", "Yes, it passed every break attempt.")}
</div>
<p data-build-in="pop 1" style="position:absolute;left:128px;bottom:88px;font-size:40px;font-weight:700;color:${C.good}">✓ 2. Proven is when they keep using it.</p>
`, `KEY: Liking it once, or passing tests, is not proof that it saves time.
DO: Fingers on "3, 2, 1", then reveal.
ANSWER: 2.
WATCH FOR 1: "Liking it today is one day. We want a week." WATCH FOR 3: "Break tests show it is safe. They don't show anyone wants it."`);

// 17 · learned
add("learned", { bg: C.bgB, gap: 40 }, `
${h2("What we learned")}
<div style="display:flex;flex-direction:column;gap:40px;flex:1;justify-content:center">
${quote("I watched my person use it without helping and fixed what went wrong.")}
${quote("Here's what it does, what it won't do, and what it still gets wrong.")}
${quote("I'll know if it really saves time after they've used it for a week.")}
</div>
`, `KEY: Students can say these three lines in their own words.
DO: Ask three students, one line each.
SHOWS IT BY (outline): they watched the person use it unaided and noted what went wrong; fixed one thing; wrote the honest about; saved Quiz Master to the portfolio. Says: "I watched them use it without helping. Here's what it does, what it won't do and what it still gets wrong."
STRETCH: decide what you will ask the person after a week.`);

// 18 · next: Module 8
add("next", { bg: C.bgA, gap: 36 }, `
${eyebrow("Next · Module 8")}
${h2("AI Inside Your Product")}
${p("Quiz Master becomes a quiz game with an AI feature, and a test.", { size: 42 })}
${p("If you continue, your person's week-later report opens Module 8, Lesson 1.", { size: 42 })}
<div style="flex:1"></div>
${pathStrip(10)}
`, `KEY: Quiz Master is shipped and it is yours. Module 8 builds on it, and the week-later report is where it begins.
SAY: You built Quiz Master in ten pieces. It is done and saved. If you continue, Module 8 turns it into a quiz game with an AI feature, and starts with what your person says after a week.
TEACHER-ONLY: Module 8 is "AI Inside Your Product" (outline). Collecting the week-later report in Module 8 Lesson 1 is product work not yet built. This is the last lesson of Module 7; the portfolio entry stands complete without the report.`);

writeDeck(here, "Can Someone Else Use It Without Me?", S, {
  s1: { description: "Opening, and what we carry in.", start: "cover" },
  s2: { description: "Watch someone use it without helping, then fix what you saw.", start: "builder-blind" },
  s3: { description: "The honest about: does, won't do, still gets wrong, if it breaks.", start: "the-about" },
  s4: { description: "Saved to the portfolio; proven only after a week.", start: "portfolio" },
  s5: { description: "What we learned, and what comes next.", start: "learned" },
});
