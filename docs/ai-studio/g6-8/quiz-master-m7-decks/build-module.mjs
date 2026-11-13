// Builds module.html: the whole of Module 7 in one place, lesson by lesson, with every slide's picture and one line
// per lesson on how it leads to the build (Suneet, 14 Nov). Reads each lesson's deck.json and shots/.
//   node build-module.mjs        (after each lesson's build + shoot)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PATH } from "./lib.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// From QUIZ-MASTER-M7-MODULE-OUTLINE.md, "The path to the build".
const LEADS = [
  "Its first call to the AI, and the Mistake Log. Every later piece calls the AI this way, and the Log records what still goes wrong.",
  "Its needs file: what the real person needs, and what it won't do. The needs drive the prompt (L4), the checks (L8) and the hand-over (L10).",
  "A question in an exact shape, checked by code. A quiz is made of checked questions; a broken one never reaches a player.",
  "Its prompt recipe, one prompt rule at a time. Better questions every run; one prompt rule later fails on purpose (L9).",
  "A tool that reads the student's chapter notes. Questions come from the book, not from guesses.",
  "Handling every kind of reply, and a tool that can refuse. The program can't crash or wander off when the AI goes off plan.",
  "A chain: plan, write, check, five questions. A whole quiz, not one question.",
  "The safe list and a person's OK. Nothing reaches people without a yes.",
  "Everything joined in one program and tested by trying to break it. This week's quiz, made, checked and held for OK.",
  "Shipped: a real person uses it without help, its honest about, saved to the portfolio. Someone's weekly time, saved.",
];

const lessons = PATH.map((piece, i) => {
  const dir = `lesson-${String(i + 1).padStart(2, "0")}`;
  const deck = JSON.parse(readFileSync(join(here, dir, "project", "deck.json"), "utf8"));
  const shots = deck.order.map((id, k) => `${dir}/shots/${String(k + 1).padStart(2, "0")}-${id}.png`).filter((p) => existsSync(join(here, p)));
  return { n: i + 1, dir, piece, title: deck.title, shots, lead: LEADS[i] };
});

const nav = lessons.map((l) => `<a href="#l${l.n}">${l.n}. ${esc(l.piece)}</a>`).join("");
const body = lessons.map((l) => `<section id="l${l.n}">
<p class="eyebrow">Lesson ${l.n} of 10 · piece ${l.n}: ${esc(l.piece)}</p>
<h2>${esc(l.title)}</h2>
<p class="lead"><b>How it leads to the build:</b> ${esc(l.lead)}</p>
<p class="meta">${l.shots.length} slides · <a href="${l.dir}/index.html">open with teacher notes</a></p>
<div class="grid">${l.shots.map((s, k) => `<a href="${s}" target="_blank"><img loading="lazy" src="${s}" alt="Lesson ${l.n}, slide ${k + 1}"></a>`).join("")}</div>
</section>`).join("\n");

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Quiz Master Module 7</title>
<style>
:root{--bg:#FFF6EA;--ink:#1B2340;--body:#46506B;--muted:#7C849A;--coral:#F2643D}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font-family:system-ui,-apple-system,sans-serif}
header{max-width:1400px;margin:0 auto;padding:28px 16px 8px}header h1{margin:0;font-size:28px}
header p{margin:8px 0 0;color:var(--body);line-height:1.5;max-width:900px}
nav{position:sticky;top:0;background:var(--bg);border-bottom:1px solid #EADFCC;padding:10px 16px;display:flex;flex-wrap:wrap;gap:8px 16px;z-index:1}
nav a{color:var(--ink);text-decoration:none;font-size:14px;font-weight:600}nav a:hover{color:var(--coral)}
section{max-width:1400px;margin:0 auto;padding:28px 16px 8px}
.eyebrow{margin:0;color:var(--coral);font-weight:700;font-size:14px}
h2{margin:4px 0 8px;font-size:24px}.lead{margin:0 0 6px;color:var(--body);line-height:1.5;max-width:900px}
.meta{margin:0 0 12px;color:var(--muted);font-size:14px}.meta a{color:var(--coral)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px}
.grid img{width:100%;display:block;border-radius:6px}
</style></head><body>
<header><h1>Quiz Master · Module 7 · Build an AI Agent</h1>
<p>The learning slides for all ten lessons, in order (step 3 of the Teach the Machine process: learning only, no story yet). Each lesson adds one piece of Quiz Master; the line under each title says how it leads to the build. Real AI replies are dashed placeholders until the examples pass.</p></header>
<nav>${nav}</nav>
${body}
</body></html>`;
writeFileSync(join(here, "module.html"), html);
console.log(`module.html: ${lessons.length} lessons, ${lessons.reduce((a, l) => a + l.shots.length, 0)} slides`);
