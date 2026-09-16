#!/usr/bin/env node
/**
 * TEACHER-KEY EVAL — the gate that stops a facilitator being handed a wrong answer.
 *
 * The 🗝️ key is the one surface a teacher trusts without checking: whatever it
 * says, she says to the class. So the failure mode here is not a broken pixel,
 * it is a room full of children taught the wrong thing. Every check below exists
 * because it would produce exactly that.
 *
 *   1. QUIZ ANSWERS ARE REAL      every question beat has exactly ONE correct
 *                                 option. Zero → the key literally renders
 *                                 "(no correct option marked)". Two → the key
 *                                 shows one answer while the child is marked
 *                                 wrong for picking the other.
 *   2. SOLUTIONS ARE LOADABLE     solutionBlocks is Blockly-shaped with real
 *                                 block types. A malformed one renders a BLANK
 *                                 canvas: she opens the key mid-class and finds
 *                                 nothing.
 *   3. COVERAGE IS HONEST         every key-eligible step in a migrated lesson
 *                                 has a `teaches` line; no create/story step
 *                                 has one (a key where nothing can be right is
 *                                 a lie about the step).
 *   4. THE LINE IS USABLE         short, informational, no stage directions, no
 *                                 em-dash, no duplicates within a lesson.
 *   5. STUDENTS NEVER SEE IT      both render sites still gate on
 *                                 teacherKeyAllowed.
 *
 * Usage:  node scripts/teacher-key-check.mjs            (report)
 *         node scripts/teacher-key-check.mjs --strict   (non-zero exit on WARN)
 *
 * Scope: PUBLISHED lessons only (a draft is in front of no teacher). Maths
 * lessons are deliberately OUT OF SCOPE (see .claude/skills/teacher-key).
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

// TEACHER_KEY_DIR lets the eval run against a fixture copy, so the gate itself
// can be mutation-tested (a check that has never failed is not a check).
const DIR = process.env.TEACHER_KEY_DIR ?? "client/src/data/projects";
// Maths lessons carry their own teaching model and are out of scope for the
// key (see the teacher-key skill). The three below shipped after this list was
// written and have been failing the gate on every push since PR #119.
const OUT_OF_SCOPE = new Set(["pizza-fractions", "cookie-jar", "merge-orchard", "ten-tower", "bridge-builder", "candy-shop-combos", "maya-tower-crew"]);
const strict = process.argv.includes("--strict");

let fails = 0;
let warns = 0;
const fail = (m) => { console.log(`  ✗ ${m}`); fails++; };
const warn = (m) => { console.log(`  ! ${m}`); warns++; };

const isQuestion = (b) => b?.type === "question" && Array.isArray(b.options);
const questionBeats = (t) => (t.theory?.beats ?? []).filter(isQuestion);
/** Mirrors hasTeacherKey() in TeacherKeyCard.tsx — keep the two in lockstep.
 *
 *  The two HAD drifted: hasTeacherKey returns true on `teaches` alone ("a check
 *  step carries the idea but no solution of its own"), while this predicate
 *  ignored it. Rule 3 below therefore reported "has a teaches line but NO key
 *  is shown" for steps whose key renders perfectly well — 14 false failures
 *  across the doodle lessons. `teaches` counts here too. */
const keyEligible = (t) =>
  t.stepType !== "create" &&
  (!!t.solutionBlocks || !!t.intendedSolution || !!t.teacherKey?.teaches || questionBeats(t).length > 0);

/** Every block type reachable in a Blockly serialization. */
function blockTypes(node, out = new Set()) {
  if (!node || typeof node !== "object") return out;
  if (typeof node.type === "string") out.add(node.type);
  for (const v of Object.values(node)) blockTypes(v, out);
  return out;
}

// Only SHIPPED lessons: the folder also holds legacy JSON that index.json no
// longer lists, and failing on a file nobody can open is noise, not signal.
let shipped = null;
try {
  const idx = JSON.parse(readFileSync(join(DIR, "index.json"), "utf8"));
  const ids = Array.isArray(idx) ? idx : (idx.projects ?? idx.ids ?? idx.lessons ?? []);
  if (Array.isArray(ids) && ids.length) shipped = new Set(ids.map((x) => (typeof x === "string" ? x : x?.id)).filter(Boolean));
} catch { /* no registry → check everything */ }
const files = readdirSync(DIR)
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .filter((f) => !shipped || shipped.has(f.replace(/\.json$/, "")));
const lessons = [];
for (const f of files) {
  const id = f.replace(/\.json$/, "");
  if (OUT_OF_SCOPE.has(id)) continue;
  let j;
  try { j = JSON.parse(readFileSync(join(DIR, f), "utf8")); } catch { continue; }
  if (!Array.isArray(j.tasks)) continue;
  // teacher-preview lessons ARE open to teachers — they list on the Projects
  // page and a teacher can play them — so the teacher key renders for them and
  // its coverage must be checked. Skipping everything but "published" made this
  // gate blind to 15 live lessons (all 10 doodle-* and all 5 blip-*), and it is
  // exactly those lessons where the keys were missing. Only `draft`, which
  // nobody can open, is out of scope.
  if (j.status && j.status !== "published" && j.status !== "teacher-preview") continue;
  lessons.push({ id, project: j });
}

for (const { id, project } of lessons) {
  const eligible = project.tasks.filter(keyEligible);
  const withLine = project.tasks.filter((t) => t.teacherKey?.teaches);
  // A lesson counts as MIGRATED once any step carries a line; only then is
  // partial coverage a failure (un-migrated lessons are simply not done yet).
  const migrated = withLine.length > 0;
  console.log(`\n${id}  ·  ${eligible.length} key steps · ${withLine.length} lines${migrated ? "" : "  (not migrated)"}`);

  const seen = new Map();
  for (const t of project.tasks) {
    const label = `${id}/${t.id}`;

    // 1 · quiz answers must be real
    questionBeats(t).forEach((b, i) => {
      const correct = b.options.filter((o) => o?.correct);
      // A commit beat is a PREDICTION the lesson never marks — no correct option
      // is the whole design, and the key says so in words. Marking one would be
      // the bug, so that is what gets flagged here.
      if (b.commit) {
        if (correct.length > 0) fail(`${label} Q${i + 1}: commit beat has a correct option — a prediction must not be marked`);
        return;
      }
      if (correct.length === 0) fail(`${label} Q${i + 1}: no option marked correct → the key shows "(no correct option marked)"`);
      else if (correct.length > 1) fail(`${label} Q${i + 1}: ${correct.length} options marked correct → the key shows one, the child is graded on another`);
      else if (!String(correct[0].label ?? "").trim()) fail(`${label} Q${i + 1}: correct option has no label → the key shows a blank answer`);
    });

    // 2 · block solutions must actually load
    if (t.solutionBlocks) {
      const types = blockTypes(t.solutionBlocks);
      if (!t.solutionBlocks.blocks?.blocks?.length) fail(`${label}: solutionBlocks has no top-level blocks → the key canvas renders EMPTY`);
      else if (types.size === 0) fail(`${label}: solutionBlocks has no block types → the key canvas renders EMPTY`);
    }

    // 3 · coverage is honest
    const line = t.teacherKey?.teaches;
    if (line && !keyEligible(t)) {
      fail(`${label}: has a teaches line but NO key is shown (stepType "${t.stepType}") → wasted/misleading content`);
    }
    if (migrated && keyEligible(t) && !line) {
      fail(`${label}: key step with no teaches line → the key shows a solution with no idea named`);
    }

    // 4 · the line has to be usable at a glance
    if (line) {
      const words = line.trim().split(/\s+/).length;
      if (words > 24) warn(`${label}: teaches line is ${words} words (aim 8-16)`);
      if (line.includes("—")) fail(`${label}: teaches line contains an em-dash (repo copy rule)`);
      if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(line)) warn(`${label}: teaches line contains emoji`);
      if (/^(say|watch|tell|ask|make sure|remind|encourage|let them)\b/i.test(line.trim())) {
        fail(`${label}: teaches line is a stage direction ("${line.slice(0, 40)}…") — it must describe the lesson, not instruct the teacher`);
      }
      const prev = seen.get(line.trim().toLowerCase());
      if (prev) warn(`${label}: teaches line duplicates ${prev} → one of them is not specific to its step`);
      else seen.set(line.trim().toLowerCase(), label);
    }
  }

  // A coding ACTIVITY step with no answer anywhere means the teacher opens the
  // key and finds nothing. The old check called that "not migrated" and passed,
  // which is exactly how a whole demo lesson can go key-less unnoticed.
  const activity = project.tasks.filter(
    (t) => t.stepType !== "create" && (
      (t.stageType && t.stageType !== "teach") || t.blockCanvas || (t.starterCode && t.validator)
    ),
  );
  const naked = activity.filter((t) => !t.solutionBlocks && !t.intendedSolution && !t.teacherNote);
  if (naked.length) {
    const where = `${naked.slice(0, 3).map((t) => t.id).join(", ")}${naked.length > 3 ? "…" : ""}`;
    fail(`${id}: ${naked.length} coding step(s) with NO answer and NO note → the key is EMPTY there (${where})`);
  }
  const noteOnly = activity.filter((t) => !t.solutionBlocks && !t.intendedSolution && t.teacherNote);
  if (noteOnly.length) {
    warn(`${id}: ${noteOnly.length} coding step(s) fall back to prose (solution never authored) — the key opens, but shows a paragraph instead of the answer`);
  }
}

// 5 · the student gate must survive every refactor
console.log("\nrender gates");
const gates = [
  // Every surface that HOSTS a coding step must render the key: the block
  // canvas, the teaching/check board, and the web block canvas. Planner shipped
  // authored solutions no teacher could open because this third one was missing.
  ["client/src/components/workspace/AppLabPanel.tsx", "teacherKeyAllowed &&"],
  ["client/src/components/workspace/LabConceptsPanel.tsx", "teacherKeyAllowed &&"],
  ["client/src/components/workspace/WebBlockLab.tsx", "teacherKeyAllowed &&"],
];
for (const [file, needle] of gates) {
  let src = "";
  try { src = readFileSync(file, "utf8"); } catch { fail(`${file}: unreadable`); continue; }
  if (!src.includes(needle)) fail(`${file}: the 🗝️ render is no longer gated on teacherKeyAllowed → a STUDENT could see the answers`);
  else console.log(`  ✓ ${file.split("/").pop()} gated on teacherKeyAllowed`);
}

// …and the file that COMPUTES the gate. Checking only the render sites was
// false assurance: deleting the student check, or defaulting the state to
// true, left every render site's `teacherKeyAllowed &&` intact and CI green.
{
  const file = "client/src/pages/ProjectWorkspacePage.tsx";
  let src = "";
  try { src = readFileSync(file, "utf8"); } catch { src = ""; }
  if (!src) fail(`${file}: unreadable — cannot prove the student guard exists`);
  else {
    if (!/useState\(false\)[^\n]*\n?/.test(src) || !src.includes("const [teacherKeyAllowed, setTeacherKeyAllowed] = useState(false)")) {
      fail(`${file}: teacherKeyAllowed no longer DEFAULTS to false → a student could see the key before whoami answers`);
    }
    if (!src.includes("isStudentSession()")) {
      fail(`${file}: the student check is gone from the gate computation → a /play session could be granted the key`);
    } else {
      const guardIdx = src.indexOf("isStudentSession()", src.indexOf("setTeacherKeyAllowed"));
      const bypassIdx = src.indexOf("computeBypass()", src.indexOf("setTeacherKeyAllowed"));
      // Order is load-bearing: the student check must come FIRST, or a
      // bypass-flagged device would hand the key to a child.
      if (guardIdx > -1 && bypassIdx > -1 && guardIdx > bypassIdx) {
        fail(`${file}: the bypass check runs BEFORE the student check → a child on a bypass-flagged device gets the key`);
      } else {
        console.log("  ✓ ProjectWorkspacePage.tsx: gate defaults false, student check first");
      }
    }
  }
}

console.log(
  `\n${fails === 0 ? "✓ teacher-key check passed" : `✗ ${fails} FAILURE(S)`}` +
  `${warns ? ` · ${warns} warning(s)` : ""}`,
);
process.exit(fails > 0 || (strict && warns > 0) ? 1 : 0);
