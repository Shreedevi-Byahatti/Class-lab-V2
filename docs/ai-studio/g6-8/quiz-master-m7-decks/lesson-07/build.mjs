// Lesson 7 learning deck: "Can it do a bigger job in steps?" (Five Questions, One Quiz). Visual-first (kids.mjs).
// Contract: ../../QUIZ-MASTER-M7-CORE-LEARNING.md, Lesson 7. Learning only: no story, no activities, no people.
//   node lesson-07/build.mjs && node build-viewer.mjs lesson-07 && node shoot.mjs lesson-07
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  K, F2, ICON, kArrow, puzzle, puzzlePath, editor, ed, bubbleSlot, kFooter, kNote,
  kSlide, kTitle, kEyebrow, kText, kLabel, fig, writeKidsDeck,
} from "../kids.mjs";
import { NOTES } from "./notes.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const S = [];
const add = (id, opts, inner, notes) => S.push({ id, html: kSlide(id, opts, inner, notes ?? NOTES[id]) });
const row = (inner, extra = "") => `<div style="display:flex;flex-direction:row;align-items:center${extra ? ";" + extra : ""}">${inner}</div>`;
const col = (inner, extra = "") => `<div style="display:flex;flex-direction:column${extra ? ";" + extra : ""}">${inner}</div>`;
const opt = (n, t) => row(`<p style="font-family:${F2.head};font-size:56px;font-weight:800;color:${K.coral};width:64px">${n}</p>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:24px;align-items:baseline");
const reveal = (t, color, top, left = 120, n = 1) =>
  `<p data-build-in="pop ${n}" style="position:absolute;left:${left}px;top:${top}px;font-family:${F2.head};font-size:42px;font-weight:800;color:${color}">${t}</p>`;
const big = (t, extra = {}) => kText(t, { size: 48, color: K.ink, weight: 800, ...extra });

// A row of linked steps, drawn (no text). slipAt = steps that slip (crossed). gates = a check between steps.
const BOXES = [K.coral, K.sun, K.teal, K.blue, K.mint];
function links(n, w = 800, { slipAt = [], gates = false, labels = null, labelSize = 38 } = {}) {
  const box = 90, gap = gates ? 120 : 70, total = n * box + (n - 1) * gap;
  const parts = [];
  for (let i = 0; i < n; i++) {
    const x = i * (box + gap);
    parts.push(`<rect x="${x}" y="5" width="${box}" height="90" rx="18" fill="${BOXES[i % BOXES.length]}" stroke="${K.line}" stroke-width="6"/>`);
    if (slipAt.includes(i)) parts.push(`<path d="M${x + 22} 28 L${x + 68} 72 M${x + 68} 28 L${x + 22} 72" stroke="${K.paper}" stroke-width="12" stroke-linecap="round"/><path d="M${x + 22} 28 L${x + 68} 72 M${x + 68} 28 L${x + 22} 72" stroke="${K.red}" stroke-width="6" stroke-linecap="round"/>`);
    if (i < n - 1) {
      const a = x + box + 10, b = x + box + gap - 10, mid = (a + b) / 2;
      if (gates) parts.push(`<path d="M${a} 50 H${mid - 24} M${mid + 24} 50 H${b}" stroke="${K.line}" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M${b - 12} 38 L${b} 50 L${b - 12} 62" fill="none" stroke="${K.line}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${mid}" cy="50" r="24" fill="${K.sky}" stroke="${K.line}" stroke-width="5"/><path d="M${mid - 11} 50 L${mid - 3} 59 L${mid + 12} 40" fill="none" stroke="${K.green}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
      else parts.push(`<path d="M${a} 50 H${b} M${b - 12} 38 L${b} 50 L${b - 12} 62" fill="none" stroke="${K.line}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  }
  const h = Math.round((w * 100) / total);
  const svgOnly = `<svg aria-label="${n} steps linked in a chain" width="${w}" height="${h}" viewBox="-4 -2 ${total + 8} 104" style="flex:none" xmlns="http://www.w3.org/2000/svg">${parts.join("")}</svg>`;
  if (!labels) return svgOnly;
  const lab = labels.map((t, i) => `<p style="position:absolute;top:${h + 6}px;left:${Math.round(((i * (box + gap) + box / 2 + 4) / (total + 8)) * w) - 130}px;width:260px;font-family:${F2.head};font-size:${labelSize}px;font-weight:800;color:${K.ink};text-align:center">${t}</p>`).join("");
  return `<div style="position:relative;flex:none;width:${w}px;height:${h + labelSize + 24}px">${svgOnly}${lab}</div>`;
}

// A chain where the check after step 1 catches a slip and the step is retried (drawn, no svg text).
function catchPic(w = 1300) {
  const box = 90, gap = 170, total = 3 * box + 2 * gap;
  const x = (i) => i * (box + gap);
  const mid = x(0) + box + gap / 2;
  const h = Math.round((w * 190) / (total + 8));
  const svg = `<svg aria-label="a check after step 1 catches a slip, and step 1 is tried again" width="${w}" height="${h}" viewBox="-4 -90 ${total + 8} 190" style="flex:none" xmlns="http://www.w3.org/2000/svg">
${[0, 1, 2].map((i) => `<rect x="${x(i)}" y="5" width="${box}" height="90" rx="18" fill="${BOXES[i]}" stroke="${K.line}" stroke-width="6"/>`).join("")}
<path d="M${x(0) + box + 10} 50 H${mid - 28} M${mid + 28} 50 H${x(1) - 12}" fill="none" stroke="${K.line}" stroke-width="6" stroke-linecap="round"/><path d="M${x(1) - 24} 38 L${x(1) - 10} 50 L${x(1) - 24} 62" fill="none" stroke="${K.line}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="${mid}" cy="50" r="28" fill="${K.sky}" stroke="${K.line}" stroke-width="5"/><path d="M${mid - 12} 38 L${mid + 12} 62 M${mid + 12} 38 L${mid - 12} 62" stroke="${K.red}" stroke-width="8" stroke-linecap="round"/>
<path d="M${x(1) + box + 10} 50 H${x(2) - 12} M${x(2) - 24} 38 L${x(2) - 10} 50 L${x(2) - 24} 62" fill="none" stroke="${K.line}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M${mid} 18 C ${mid} -70, ${x(0) + box / 2} -70, ${x(0) + box / 2} -2" fill="none" stroke="${K.coral}" stroke-width="7" stroke-linecap="round"/><path d="M${x(0) + box / 2 - 12} -16 L${x(0) + box / 2} -1 L${x(0) + box / 2 + 12} -16" fill="none" stroke="${K.coral}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
  return `<div style="position:relative;flex:none;width:${w}px;height:${h}px">${svg}<p style="position:absolute;left:${Math.round(w * 0.04)}px;top:0;font-family:${F2.head};font-size:40px;font-weight:800;color:${K.coral}">caught here, not at the end</p></div>`;
}

// 1 · cover
add("cover", { bg: K.cream, gap: 24 }, `
${row(`${col(`${kEyebrow("Module 7 · Build an AI Agent · Lesson 7 of 10")}
<h1 style="font-family:${F2.head};font-size:108px;font-weight:800;line-height:1.02;color:${K.ink}">Can it do a bigger job in steps?</h1>
${kText("Today Quiz Master gains a chain: plan, write, check, five questions.", { size: 40 })}`, "gap:20px;flex:1")}
${links(3, 600)}`, "gap:48px;flex:1")}
${kText("Quiz Master, piece by piece", { size: 28, weight: 800, color: K.muted })}
${puzzlePath(7)}
`);

// 2 · today
const todayRow = (icon, t) => row(`<div style="width:480px;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 46, color: K.ink, weight: 700 })}`, "gap:32px");
add("today", { bg: K.sky, gap: 28 }, `
${kTitle("Today we will learn")}
${col(`
${todayRow(links(3, 420), "A chain: each step feeds the next.")}
${todayRow(links(3, 420, { slipAt: [1] }), "Each step can slip, and slips add up.")}
${todayRow(links(3, 440, { gates: true }), "A check between steps catches a slip.")}
${todayRow(links(2, 280), "Fewer steps can be safer.")}
`, "gap:24px;flex:1;justify-content:center")}
`);

// 3 · remember
add("remember", { bg: K.cream, gap: 28 }, `
${kEyebrow("You already have this · Lessons 3, 5 and 6")}
${kTitle("Three pieces you will use inside each step")}
${row(`${fig(ICON.braces(230), "Lesson 3", "check the shape before you use it", 520)}
${fig(ICON.wrench(230), "Lesson 5", "a tool gives it your notes", 520)}
${fig(ICON.shield(230), "Lesson 6", "check what came back, every time", 520)}`, "gap:0;justify-content:center;flex:1")}
`);

// 4 · what a chain is
add("chain-is", { bg: K.sand, gap: 24 }, `
${kTitle("A chain: each step feeds the next")}
${row(`${fig(ICON.thought(280), "plan", "pick the topics", 400)}${kArrow(110)}${fig(ICON.bubble(280), "write", "one question each", 400)}${kArrow(110)}${fig(ICON.shield(280), "check", "does it hold up", 400)}`, "gap:8px;justify-content:center;flex:1")}
${big(`A <b style="color:${K.coral}">chain</b> is steps where each answer goes into the next step.`, { size: 46, align: "center" })}
${kNote("A teaching picture, not a real result.")}
`);

// 5 · feed
add("feed", { bg: K.cream, gap: 28 }, `
${kTitle("Each answer goes into the next call")}
${row(`${editor([`plan = ${ed.k("await")} ai.${ed.f("ask")}(${ed.s('"Plan 5 quiz topics, one per line."')})`, `${ed.k("for")} topic ${ed.k("in")} plan.${ed.f("split")}(${ed.s('"\\n"')}):`, `    q = ${ed.k("await")} ai.${ed.f("ask")}(${ed.s('"Write a question on: "')} + topic)`], { width: 1180, size: 31 })}
${col(`${row(`${ICON.bubble(130)}${kArrow(70)}${ICON.bubble(130)}`, "gap:8px")}${kLabel("step 2 gets the answer from step 1", { size: 36 })}`, "align-items:center;gap:16px;width:480px")}`, "gap:32px;flex:1;justify-content:center")}
`);

// 6 · pass it on
add("pass-on", { bg: K.sky, gap: 28 }, `
${kTitle("Pass on what the next step needs")}
${col(`${row(`${ICON.cross(110)}${col(`${editor([`q = ${ed.k("await")} ai.${ed.f("ask")}(${ed.s('"Write a question."')})`], { width: 1300, size: 36 })}${kText("The topic is lost. The step starts blank.", { size: 38, color: K.red, weight: 800 })}`, "gap:12px")}`, "gap:32px")}
${row(`${ICON.tick(110)}${col(`${editor([`q = ${ed.k("await")} ai.${ed.f("ask")}(${ed.s('"Write a question on: "')} + topic)`], { width: 1300, size: 36 })}${kText("The topic is passed on.", { size: 38, color: K.green, weight: 800 })}`, "gap:12px")}`, "gap:32px")}`, "gap:48px;flex:1;justify-content:center")}
`);

// 7 · predict
add("predict", { bg: K.cream, gap: 20 }, `
${kEyebrow("Predict first · write a number from 0 to 10")}
${kTitle("Run the whole chain 10 times. How many come out right?")}
${col(`${links(3, 1200, { labels: ["plan", "write", "check"], labelSize: 44 })}
${kText("The chain has 3 steps.", { size: 44, color: K.ink, weight: 800 })}
${kText("Pretend each step is right 9 times in 10.", { size: 44, color: K.ink, weight: 800 })}
${kText("A whole run is right only if all 3 steps are right.", { size: 44, color: K.ink, weight: 800 })}`, "gap:24px;flex:1;justify-content:center")}
`);

// 8 · count whole runs
const runRow = (n, marks) => row(`<p style="font-family:${F2.mono};font-size:42px;font-weight:600;color:${K.muted};width:200px">run ${n}</p>${marks.split("").map((m) => (m === "o" ? ICON.tick(84) : ICON.cross(84))).join("")}`, "gap:6px");
const runs = ["ooo", "ooo", "oxo", "ooo", "ooo", "xoo", "ooo", "ooo", "oox", "ooo"];
add("count", { bg: K.sand, gap: 24 }, `
${kTitle("Count the whole runs")}
${row(`${col(runs.slice(0, 5).map((m, i) => runRow(i + 1, m)).join(""), "gap:26px")}${col(runs.slice(5).map((m, i) => runRow(i + 6, m)).join(""), "gap:26px")}`, "gap:120px;flex:1;justify-content:center")}
${kNote("A teaching picture: 10 pretend runs, 3 steps each. Not real numbers.")}
<p data-build-in="pop 1" style="position:absolute;left:120px;top:855px;font-family:${F2.head};font-size:50px;font-weight:800;color:${K.coral}">Right all the way through: 7 of 10. Not 9.</p>
`);

// 9 · slips add up
const barRow = (n, tenths, label) => row(`<div style="width:640px;display:flex;justify-content:flex-end">${links(n, n === 1 ? 84 : n === 3 ? 380 : 580)}</div><div style="height:50px;width:${tenths * 90}px;background:${K.teal};border-radius:25px;border:5px solid ${K.line}"></div>${kLabel(label, { size: 44, color: K.ink })}`, "gap:32px");
add("add-up", { bg: K.cream, gap: 24 }, `
${kTitle("Slips add up")}
${kText("Whole runs right, out of 10", { size: 34, color: K.muted, weight: 800 })}
${col(`${barRow(1, 9, "about 9")}${barRow(3, 7, "about 7")}${barRow(5, 6, "about 6")}`, "gap:36px;flex:1;justify-content:center")}
${big("More steps, more places to slip.", { size: 44 })}
${kNote("A teaching picture with pretend numbers: each step is right 9 times in 10.")}
`);

// 10 · check: true or false
const ideaRow = (icon, t, ans, color, n, top) => `<div style="position:absolute;left:120px;top:${top}px;display:flex;flex-direction:row;align-items:center;gap:28px"><div style="width:200px;display:flex;justify-content:center">${icon}</div><p style="font-size:44px;font-weight:700;color:${K.ink};width:900px">${t}</p></div>
<p data-build-in="pop ${n}" style="position:absolute;left:1340px;top:${top + 14}px;font-family:${F2.head};font-size:44px;font-weight:800;color:${color}">${ans}</p>`;
add("check-ideas", { bg: K.sand, gap: 28 }, `
${kEyebrow("Your turn · say it aloud: true or false")}
${kTitle("Is it true?")}
${ideaRow(links(3, 190), "Each step works, so the whole chain works.", "✗ false", K.red, 1, 340)}
${ideaRow(links(5, 190), "More steps make it smarter.", "✗ false", K.red, 2, 520)}
${ideaRow(links(3, 190, { slipAt: [0] }), "A slip early can look fine at the end.", "✓ true", K.green, 3, 700)}
`);

// 11 · check between steps
add("between", { bg: K.sky, gap: 24 }, `
${kTitle("A check between steps")}
${row(catchPic(1500), "justify-content:center;flex:1")}
${big("Catch a slip before it spreads.", { align: "center" })}
${kNote("A teaching picture, not a real result.")}
`);

// 12 · the check in code
add("between-code", { bg: K.cream, gap: 28 }, `
${kTitle("In code, a check is an if")}
${row(`${editor([`plan = ${ed.k("await")} ai.${ed.f("ask")}(${ed.s('"Plan 5 topics."')})`, `${ed.k("if")} ${ed.k("not")} ${ed.f("plan_ok")}(plan):`, `    plan = ${ed.k("await")} ai.${ed.f("ask")}(${ed.s('"Plan 5 topics."')})`], { width: 1100, size: 35 })}
${col(`${links(2, 440, { gates: true })}${kLabel("check, then retry once", { size: 38 })}`, "align-items:center;gap:16px;width:520px")}`, "gap:40px;flex:1;justify-content:center")}
`);

// 13 · check raises the count
add("check-raises", { bg: K.sand, pad: "96px 120px 150px", gap: 24 }, `
${kTitle("Count both: did the check help?")}
${row(`${col(`${kLabel("No check between steps", { size: 42 })}${links(3, 560)}${bubbleSlot("whole runs right out of 10", { w: 700, h: 190, size: 32 })}`, "gap:24px;align-items:center;flex:1")}
${col(`${kLabel("A check between steps", { size: 42 })}${links(3, 640, { gates: true })}${bubbleSlot("whole runs right out of 10", { w: 700, h: 190, size: 32 })}`, "gap:24px;align-items:center;flex:1")}`, "gap:48px;flex:1")}
${kText("Same chain, same 10 runs. Count both.", { size: 42, color: K.ink, weight: 800 })}
${kFooter("counts from the simulation, using pretend chances.")}
`);

// 14 · fewer steps
add("fewer", { bg: K.cream, gap: 28 }, `
${kTitle("Fewer steps is a choice too")}
${col(`${row(`<div style="width:900px;display:flex;justify-content:center">${links(5, 860, { slipAt: [] })}</div>${kText("5 steps: 5 places to slip", { size: 44, color: K.ink, weight: 800 })}`, "gap:32px")}
${row(`<div style="width:900px;display:flex;justify-content:center">${links(3, 520)}</div>${kText("3 steps: 3 places to slip", { size: 44, color: K.ink, weight: 800 })}`, "gap:32px")}`, "gap:56px;flex:1;justify-content:center")}
${big("Ask of every step: is it worth it?", { size: 44 })}
`);

// 15 · stretch
add("stretch", { bg: K.sky, gap: 28 }, `
${kEyebrow("Stretch · Grade 8 or a strong student")}
${kTitle("Why about 7? Multiply the chances.")}
${col(`${links(3, 700)}
<p style="font-family:${F2.mono};font-size:96px;font-weight:600;color:${K.ink}">0.9 × 0.9 × 0.9 ≈ 0.73</p>
${kText("About 73 whole runs in 100, so about 7 in 10.", { size: 44, color: K.ink, weight: 800 })}
${kText("9 in 10 per step is a teaching number until we measure it.", { size: 36, color: K.muted })}`, "gap:24px;flex:1;justify-content:center")}
`);

// 16 · check: where to look
add("check-look", { bg: K.cream, gap: 28 }, `
${kEyebrow("Check · hold up 1, 2 or 3 fingers")}
${kTitle("The finished quiz is bad. Where do you look?")}
${row(`${col(`${opt("1", "Only at the last step.")}${opt("2", "At each step's answer, from the first.")}${opt("3", "Ask the AI if it is sure.")}`, "gap:32px;flex:1")}
${col(`${links(4, 560, { slipAt: [] })}${row(ICON.magnifier(150))}`, "gap:12px;align-items:center;width:600px")}`, "gap:40px;flex:1")}
${reveal("✓ 2. A slip early can hide until the end.", K.green, 900)}
`);

// 17 · learned
const said = (icon, t) => row(`<div style="width:240px;display:flex;justify-content:center">${icon}</div>${kText(t, { size: 40, color: K.ink, weight: 700 })}`, "gap:28px");
add("learned", { bg: K.sand, gap: 28 }, `
${kTitle("What we learned")}
${row(`${col(`${said(links(3, 200), "Each step's answer feeds the next one.")}
${said(links(3, 200, { slipAt: [1] }), "Each step can slip, so a whole run fails more often than one step.")}
${said(links(3, 220, { gates: true }), "A check between steps catches a slip early.")}`, "gap:40px;flex:1")}
${col(`${puzzle(240, "today")}${kLabel("Piece 7 is in", { size: 36, color: K.coral })}${kText("a chain of steps", { size: 30, align: "center" })}`, "align-items:center;gap:8px;width:360px")}`, "gap:32px;flex:1")}
`);

// 18 · next
add("next", { bg: K.cream, gap: 24 }, `
${kEyebrow("Next time · Lesson 8")}
${row(`${col(`${kTitle("What must it never do on its own?")}${kText("Next Quiz Master gains a safe list, and a person's OK.", { size: 40 })}`, "gap:20px;flex:1")}${row(`${puzzle(220, "later")}${ICON.okStamp(200)}${ICON.lock(150)}`, "align-items:center;gap:8px")}`, "gap:48px;flex:1")}
${puzzlePath(8)}
`);

writeKidsDeck(here, "Can It Do a Bigger Job in Steps?", S, {
  s1: { description: "Opening: what we will learn, and what we carry in.", start: "cover" },
  s2: { description: "A chain: each step's answer feeds the next.", start: "chain-is" },
  s3: { description: "Each step can slip, and slips add up.", start: "predict" },
  s4: { description: "A check between steps catches a slip early.", start: "between" },
  s5: { description: "Fewer steps is a choice, and the stretch.", start: "fewer" },
  s6: { description: "What we learned, and what comes next.", start: "learned" },
});
