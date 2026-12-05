// The G2 story check: MODULE-STORY.md read against the house rules in docs/curriculum-v2/MODULE-BRIEF.md ("G2: the
// module story and the portfolio project"). Errors are only the rules Suneet set (captions, Concy, grade names, every
// lesson adds a piece, the story asks a question, no gaps); counts and taste are warnings, and the critics judge the rest.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { moduleDir, lessonKey } from "./paths.mjs";
import { BANNED, UK_WORDS } from "./deck.mjs";
import { bandOf, effectiveModule } from "./curriculum.mjs";

/** The sections MODULE-BRIEF.md asks for, as `## ` headings, in any order. */
export const STORY_SECTIONS = ["Premise", "Cast and places", "The visible thread", "The portfolio project", "Lessons", "Variety table", "Picture list", "What the app cannot do yet"];
/** The portfolio project's labeled lines. */
export const PROJECT_ITEMS = ["What it is", "Where the app saves and shows it", "Who sees it at the end", "What the child takes home"];
/** Each lesson block's labeled lines (### N01: title). Captions is a numbered list under its label. */
export const LESSON_ITEMS = ["Question card", "Captions", "Closing beat", "Next time", "Adds to the project"];
/** The variety table's columns (MODULE-BRIEF.md). "Centrepiece" is accepted for "Centerpiece". */
export const VARIETY = ["Lesson", "Hook", "Centerpiece", "Thinking type", "Who with", "Off-screen moment", "Surprise", "Choice", "New look", "Payoff"];
/** Modules whose lessons never show Concy: the teacher introduces Concy in class (MODULE-BRIEF.md G2 rule 1). */
const NO_CONCY = new Set(["AI02"]);
const CAPTION_MAX = 10;

const GRADE = [/\bgrades?\s*(k\b|\d|one\b|two\b|three\b)/i, /\b(first|second|third|1st|2nd|3rd)[- ]grade/i, /\bkindergarten\b/i];

/** `## Name` sections of a markdown text, keyed by heading. */
function sections(md, level) {
  const marker = "#".repeat(level) + " ";
  const out = new Map();
  let name = null, buf = [];
  for (const line of md.split("\n")) {
    if (line.startsWith(marker)) { if (name !== null) out.set(name, buf.join("\n")); name = line.slice(marker.length).trim(); buf = []; }
    else if (level === 2 && /^# /.test(line)) { if (name !== null) out.set(name, buf.join("\n")); name = null; buf = []; }
    else if (name !== null) buf.push(line);
  }
  if (name !== null) out.set(name, buf.join("\n"));
  return out;
}

/** "- **Label:** text" (text may continue on following indented lines until the next "- **"). */
function item(block, label) {
  const lines = block.split("\n");
  const i = lines.findIndex((l) => new RegExp(`^\\s*[-*]\\s+\\*\\*${label}:?\\*\\*:?`, "i").test(l));
  if (i < 0) return null;
  const first = lines[i].replace(new RegExp(`^\\s*[-*]\\s+\\*\\*${label}:?\\*\\*:?\\s*`, "i"), "");
  const rest = [];
  for (const l of lines.slice(i + 1)) { if (/^\s*[-*]\s+\*\*/.test(l) || /^#/.test(l)) break; rest.push(l); }
  return { first: first.trim(), rest };
}

function table(block) {
  const rows = block.split("\n").filter((l) => /^\s*\|/.test(l)).map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
  if (rows.length < 2) return null;
  return { head: rows[0], rows: rows.slice(2) };
}

const keyOf = (heading) => { try { return lessonKey((heading.match(/(?:[A-Z]{2,5}\d{2}-)?[NL]\d{1,2}|Lesson\s+\d{1,2}/i) ?? [""])[0].replace(/Lesson\s+/i, "")); } catch { return null; } };

/** Check MODULE-STORY.md. Returns { exists, errors, warnings, lessons } where lessons are the keys found. */
export function checkStory(moduleId, { text, lessons } = {}) {
  const p = join(moduleDir(moduleId), "MODULE-STORY.md");
  if (text === undefined) { if (!existsSync(p)) return { exists: false, errors: ["no MODULE-STORY.md yet (studio_write_doc)"], warnings: [], lessons: [] }; text = readFileSync(p, "utf8"); }
  const want = (lessons ?? effectiveModule(moduleId).lessons.map((l) => l["Lesson #"])).map(lessonKey);
  const band = bandOf(moduleId);
  const errors = [], warnings = [];
  const secs = sections(text, 2);
  for (const s of STORY_SECTIONS) if (![...secs.keys()].some((k) => k.toLowerCase().startsWith(s.toLowerCase()))) errors.push(`no "## ${s}" section`);
  const sec = (s) => [...secs.entries()].find(([k]) => k.toLowerCase().startsWith(s.toLowerCase()))?.[1] ?? "";

  // The whole document: em dashes, grade names, US spelling.
  if (/—/.test(text)) errors.push("em dash found: use a comma, colon or full stop");
  for (const re of GRADE) { const m = text.match(re); if (m) errors.push(`grade name "${m[0]}": never name a grade in anything a teacher reads`); }
  for (const [re, us] of UK_WORDS) if (re.test(text)) warnings.push(`UK spelling: use ${us} (US setting)`);

  // The portfolio project: one artifact, with where it lives, who sees it and what goes home.
  const proj = sec("The portfolio project");
  for (const label of PROJECT_ITEMS) { const it = item(proj, label); if (!it) errors.push(`the portfolio project has no "- **${label}:**" line`); else if (!(it.first || it.rest.join("").trim())) errors.push(`the portfolio project's "${label}" is empty`); }

  // One block per lesson in the approved plan, in order.
  const blocks = [...sections(sec("Lessons"), 3).entries()].map(([h, b]) => ({ h, b, key: keyOf(h) }));
  const got = blocks.map((x) => x.key);
  for (const k of want) if (!got.includes(k)) errors.push(`lesson ${k} has no "### N${k}: ..." block under "## Lessons"`);
  for (const x of blocks) if (!x.key || !want.includes(x.key)) errors.push(`"### ${x.h}" is not a lesson in the approved plan (${want.map((k) => `N${k}`).join(", ")})`);
  const ordered = got.filter((k) => want.includes(k));
  if (ordered.join() !== want.filter((k) => got.includes(k)).join()) errors.push("the lesson blocks are not in the plan's order");

  const pieces = new Map();
  for (const { h, b, key } of blocks) {
    if (!key) continue;
    const L = `N${key}`;
    for (const label of LESSON_ITEMS) { const it = item(b, label); if (!it) errors.push(`${L}: no "- **${label}:**" line`); else if (label !== "Captions" && !(it.first || it.rest.join("").trim())) errors.push(`${L}: "${label}" is empty`); }
    const q = item(b, "Question card");
    if (q && !/\?\s*$/.test(q.first)) errors.push(`${L}: the question card must be a question (end with "?"): the story asks, the slides answer`);
    const cap = item(b, "Captions");
    const caps = cap ? cap.rest.filter((l) => /^\s*\d+[.)]\s+/.test(l)).map((l) => l.replace(/^\s*\d+[.)]\s+/, "").trim()) : [];
    if (cap && !caps.length) errors.push(`${L}: the captions must be a numbered list under "- **Captions:**"`);
    if (caps.length && caps.length !== 4) warnings.push(`${L}: ${caps.length} opening captions; the brief plans about 4 opening pictures`);
    caps.forEach((c, j) => { if (!c) errors.push(`${L}: caption ${j + 1} is empty`); });
    for (const c of caps) {
      const n = c.split(/\s+/).filter(Boolean).length;
      if (n > CAPTION_MAX) errors.push(`${L}: caption "${c.slice(0, 60)}" has ${n} words; a caption is one line of ${CAPTION_MAX} words or fewer`);
      if (/\bbecause\b/i.test(c)) warnings.push(`${L}: caption "${c.slice(0, 60)}" gives a reason; a caption sets the scene and the goal, and the slides find the reason`);
    }
    // Child-facing lines: the captions, the question, the closing beat and next time.
    const childText = [q?.first, ...caps, item(b, "Closing beat")?.first, item(b, "Next time")?.first].filter(Boolean).join("\n");
    for (const [re, word] of band === "LC" ? BANNED : BANNED.slice(-2)) if (re.test(childText)) errors.push(`${L}: banned word in a child-facing line: ${word}`);
    if (NO_CONCY.has(moduleId) && /\bConcy\b/i.test(b)) errors.push(`${L}: Concy appears; in ${moduleId} the teacher introduces Concy in class, and no lesson shows Concy`);
    const piece = item(b, "Adds to the project");
    const pieceText = piece ? [piece.first, ...piece.rest].join(" ").trim() : "";
    if (piece && (!pieceText || /^(none|nothing|n\/a|-)\.?$/i.test(pieceText))) errors.push(`${L}: adds nothing to the project; every lesson adds a real piece, and no lesson stands alone`);
    if (pieceText) { const k = pieceText.toLowerCase(); if (pieces.has(k)) errors.push(`${L}: adds the same piece as N${pieces.get(k)} ("${pieceText.slice(0, 60)}")`); else pieces.set(k, key); }
  }

  // The variety table: one row per lesson, no empty cell; "same frame, one new thing".
  const t = table(sec("Variety table"));
  if (!t) errors.push('the variety table under "## Variety table" is missing or empty');
  else {
    const head = t.head.map((c) => c.replace(/^Centrepiece$/i, "Centerpiece").toLowerCase());
    const missing = VARIETY.filter((c) => !head.includes(c.toLowerCase()));
    if (missing.length) errors.push(`the variety table has no column for: ${missing.join(", ")}`);
    const rowsBy = new Map(t.rows.map((r) => [keyOf(r[0] ?? ""), r]));
    for (const k of want) {
      const r = rowsBy.get(k);
      if (!r) { errors.push(`the variety table has no row for N${k}`); continue; }
      const empty = head.map((c, i) => (!String(r[i] ?? "").trim() || /^(-|n\/a|tbd|\?)$/i.test(String(r[i]).trim()) ? t.head[i] : null)).filter(Boolean);
      if (empty.length) errors.push(`the variety table's N${k} row has gaps: ${empty.join(", ")}`);
    }
    for (const col of ["hook", "centerpiece"]) {
      const i = head.indexOf(col);
      if (i < 0) continue;
      want.forEach((k, j) => { const a = rowsBy.get(k)?.[i], b = rowsBy.get(want[j + 1])?.[i]; if (a && b && a.toLowerCase() === b.toLowerCase()) warnings.push(`N${k} and N${want[j + 1]} have the same ${col} ("${a}"); keep the frame, change one thing`); });
    }
  }
  return { exists: true, errors, warnings, lessons: got.filter(Boolean) };
}

/** A skeleton of MODULE-STORY.md in the shape the check reads, for the module's lessons. */
export function storySkeleton(moduleId) {
  const ls = effectiveModule(moduleId).lessons;
  return [
    `# ${moduleId} story and portfolio project`, "",
    "## Premise", "", "(2-3 options with your recommendation, then the chosen one in one sentence)", "",
    "## Cast and places", "", "## The visible thread", "",
    "## The portfolio project", "", ...PROJECT_ITEMS.map((l) => `- **${l}:** `), "- **The piece each lesson adds:** (see each lesson)", "",
    "## Lessons", "",
    ...ls.flatMap((l) => [`### N${lessonKey(l["Lesson #"])}: ${l.Title}`, "", "- **Question card:** ...?", "- **Captions:**", "  1. ", "  2. ", "  3. ", "  4. ", "- **Closing beat:** ", "- **Next time:** ", `- **Adds to the project:** (the curriculum's piece: ${l["Project piece"]})`, ""]),
    "## Variety table", "", `| ${VARIETY.join(" | ")} |`, `| ${VARIETY.map(() => "---").join(" | ")} |`,
    ...ls.map((l) => `| N${lessonKey(l["Lesson #"])} | ${VARIETY.slice(1).map(() => " ").join(" | ")} |`), "",
    "## Picture list", "", "## What the app cannot do yet", "",
  ].join("\n");
}

