/**
 * Paid Doodle L1 (doodle-l1-name-check): every model result the lesson's WORDS
 * state is pinned to the real prepared model, so a pack or engine change cannot
 * leave the teaching false. Runs inside validate:lessons.
 *
 * It scans every string in the lesson for a model claim:
 *   "AI says|said|chose <Name>", "gets <Name>"  and  "card <N>"
 * Each one must be DECLARED below against the fixture it is about, and the real
 * classify run (lib/doodle/l1Puzzles.runPrepared, k = 1, doodle-l1-teacher)
 * must agree. An undeclared claim fails too: new copy has to be pinned here.
 * Live diagrams (doodle-l1-cards, doodle-l1-match) compute their own result and
 * need no entry; the generated SVGs are checked by
 * doodle-l1-name-check-diagrams.mts --check.
 *
 *   pnpm -F @class-lab/api exec tsx ../scripts/doodle-l1-name-check-truth.mts
 */
import { readFileSync } from "node:fs";
import { L1_FIXTURES, cardNumber, nameWord, runPrepared } from "../client/src/lib/doodle/l1Puzzles.ts";

// an optional path lets the check be proven against a deliberately broken copy
const lesson = JSON.parse(readFileSync(process.argv[2] ?? new URL("../client/src/data/projects/doodle-l1-name-check.json", import.meta.url), "utf8"));

/** `names`: per input, in order, the name the text gives it (each must appear in the text). */
type Claim = { task: string; text: string; input: string; says?: string; cards?: number[]; names?: string[] };
/** One row per sentence that states a model result. `text` is a unique substring of it. */
const CLAIMS: Claim[] = [
  // Learn 2: the worked example (I do) and the child's turn (we do)
  { task: "picture-name-clue", text: "Card 5 looks the most like it. Card 5 is named Triangle. So the picture AI says Triangle.", input: L1_FIXTURES.learnTriangle, says: "Triangle", cards: [5] },
  { task: "picture-name-clue", text: "Card 2. Its name is Circle. So the picture AI says Circle.", input: "doodle-l1-name-check/l1n-intro-circle", says: "Circle", cards: [2] },
  // Studio A: the three drawings the child names and then runs (teacher note)
  { task: "be-the-namer", text: "the circle gets Circle from card 2; the triangle gets Triangle from card 5; her drawing gets Circle from card 2", input: L1_FIXTURES.namer.join("+"), cards: [2, 5, 2], names: ["Circle", "Triangle", "Circle"] },
  // the story object: her drawing (Learn 5, the sign)
  { task: "follow-a-guess", text: "Her drawing and card 2", input: L1_FIXTURES.herDrawing, cards: [2] },
  { task: "same-name-different-look", text: "You know how the AI chose Circle", input: L1_FIXTURES.herDrawing, says: "Circle" },
  { task: "same-name-different-look", text: "her drawing gets Circle from card 2", input: L1_FIXTURES.herDrawing, cards: [2], names: ["Circle"] },
  { task: "compare-two-guesses", text: "the pointy triangle gets Triangle from card 4. The triangle with rounded-off corners gets Circle from card 2.", input: `${L1_FIXTURES.findTriangle}+${L1_FIXTURES.findRounded}`, cards: [4, 2], names: ["Triangle", "Circle"] },
  { task: "fix-the-checker", text: "gives Circle, from card 3, a Circle card", input: L1_FIXTURES.debugCircle, cards: [3] },
  // checkpoint 2 Q3 describes the Debug drawing; Q5 describes the drawing its picture shows (Learn 2's worked example)
  { task: "final-checkpoint", text: "picture AI says Circle. The drawing is lumpy", input: L1_FIXTURES.debugCircle, says: "Circle" },
  { task: "final-checkpoint", text: "picture AI said Triangle. What do you do?", input: L1_FIXTURES.learnTriangle, says: "Triangle" },
];

const problems: string[] = [];
const strings = (task: Record<string, unknown>) => {
  const out: string[] = [];
  const walk = (v: unknown) => { if (typeof v === "string") out.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  walk(task);
  return out;
};
const run = (ref: string) => { const r = runPrepared({ ref }, "truth", 0); if (!r) problems.push(`no model result for ${ref}`); return r; };

for (const task of lesson.tasks) {
  const declared = CLAIMS.filter((c) => c.task === task.id);
  for (const s of strings(task)) {
    // a sentence that states a model result must be declared (images and ids are not sentences)
    if (s.startsWith("/") || s.includes("doodle-l1-")) continue;
    const said = /\bAI (?:says|said|chose) (Circle|Triangle)\b/.test(s) || /\bgets? (Circle|Triangle)\b/.test(s);
    // case-insensitive: a reveal that opens "Card 5 ..." is a claim too
    const card = /\bcard \d\b/i.test(s);
    if ((said || card) && !declared.some((c) => s.includes(c.text))) problems.push(`${task.id}: undeclared model claim, pin it in CLAIMS: "${s.slice(0, 90)}"`);
  }
  for (const c of declared) {
    const where = strings(task).filter((s) => s.includes(c.text));
    if (where.length !== 1) { problems.push(`${task.id}: claim text found ${where.length}× (want once): "${c.text}"`); continue; }
    const runs = c.input.split("+").map(run);
    if (runs.some((r) => !r)) continue;
    if (c.says && runs.some((r) => nameWord(r!.returned) !== c.says)) problems.push(`${task.id}: copy says ${c.says}, the model says ${runs.map((r) => nameWord(r!.returned)).join("/")} for ${c.input}`);
    if (c.names) {
      const real = runs.map((r) => nameWord(r!.returned));
      if (JSON.stringify(real) !== JSON.stringify(c.names)) problems.push(`${task.id}: copy names ${c.names.join(",")}, the model says ${real.join(",")} for ${c.input}`);
      for (const n of c.names) if (!where[0].includes(n)) problems.push(`${task.id}: claim text does not say ${n}`);
    }
    if (c.cards) {
      const real = runs.map((r) => cardNumber(r!.matchedCardId));
      if (JSON.stringify(real) !== JSON.stringify(c.cards)) problems.push(`${task.id}: copy names card ${c.cards.join(",")}, the model matched card ${real.join(",")} for ${c.input}`);
      for (const n of c.cards) if (!new RegExp(`\\bcard ${n}\\b`, "i").test(where[0])) problems.push(`${task.id}: claim text does not name card ${n}`);
    }
  }
}

if (problems.length) { console.error(`✗ doodle-l1-name-check copy truth: ${problems.length} problem(s)`); for (const p of problems) console.error(`  · ${p}`); process.exit(1); }
console.log(`✓ doodle-l1-name-check copy truth: ${CLAIMS.length} model claims match the real prepared model; no undeclared claims`);
