/**
 * Who the pedagogical gates cover — and, just as importantly, who they do not.
 *
 * WHY THIS EXISTS. Four quality gates (titles, pacing, assessment, vocabulary)
 * were written while Teach the Machine was being built, each with the ten
 * doodle lesson ids hard-coded at the top. They encode properties that are not
 * about doodle at all: a title has to fit the rail, a 45-minute class has to
 * have the child doing something, a question has to be able to measure
 * something, a word has to be explained before it is used.
 *
 * Because the ids were hard-coded, twenty Grades 6-8 lessons were authored,
 * reviewed, gated, shipped to staging and reviewed twice more entirely OUTSIDE
 * every pedagogical gate this repo owns. Three separate reviews said so before
 * it was fixed. `engineering-track.md` (G9) had recorded on day one that these
 * four should be adopted "rather than earning them again"; zero were.
 *
 * So enrolment is now a DECISION, not an accident:
 *   - every module in the catalog must appear below
 *   - it either lists the gates it is held to, or states why it is not
 *   - `assertCoverage()` fails the build when a new module appears in neither,
 *     which is the property that stops this recurring for module 9
 *
 * An exemption is a debt with a name on it, not an exclusion.
 */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const PROJ = join(ROOT, "client", "src", "data", "projects");
const MODULES = join(ROOT, "client", "src", "data", "catalog", "modules.json");

/** Every gate this registry governs. */
export const GATES = ["titles", "pacing", "assessment", "vocab", "format"];

/**
 * Per-module enrolment. `gates` lists what it is held to; `why` explains a
 * module held to `format` ALONE — i.e. waived from the four content-quality
 * bars because it shipped before them. `format` itself is never waived: it is
 * the structural invariant that one lesson uses one teaching renderer, it costs
 * nothing to satisfy, and every module in the catalog satisfies it today.
 * `terms` is the vocabulary map for the `vocab` gate: a word the lessons use,
 * and the lesson id by which it must have been explained.
 */
const ENROLMENT = {
  // ── Grades 1-2, the module these gates were written for ──────────────────
  "teach-the-machine": {
    gates: ["titles", "pacing", "assessment", "vocab", "format"],
    // A six-year-old reads the rail label and the panel heading as the same
    // thing, so they must BE the same thing.
    oneNamePerStep: true,
  },

  // ── Grades 6-8 AI Studio. Enrolled here for the first time, which is the
  //    whole point of the rescope. `terms` is this band's vocabulary contract:
  //    a word the lessons put in front of a child, and the lesson by which it
  //    must have been explained to them. ──────────────────────────────────
  "build-an-ai-agent": {
    gates: ["titles", "pacing", "assessment", "vocab", "format"],
    // NOT oneNamePerStep, and this is a decision rather than an oversight.
    // The rail here is a LABEL in a list ("Read the trace") and the panel is a
    // teaching HEADLINE on a slide ("An agent you cannot watch is one you
    // cannot fix"). For 11-14s reading a slide beside a step list that is a
    // deliberate two-level structure. The length rule still applies to the
    // rail title, because truncation is a fact about the screen either way.
    oneNamePerStep: false,
    terms: {
      // L1 (rebuilt 2026-10-27) teaches one word: prompt. It no longer says
      // "cassette" or "hallucination" to a child.
      "prompt": "agent-l1-full-command",
      "tool call": "agent-l4-give-it-hands",
      "guardrail": "agent-l7-guardrails",
      "blast radius": "agent-l7-guardrails",
      "trace": "agent-l4-give-it-hands",
      "chain": "agent-l6-chaining",
    },
  },
  "ai-inside-your-product": {
    gates: ["titles", "pacing", "assessment", "vocab", "format"],
    // NOT oneNamePerStep, and this is a decision rather than an oversight.
    // The rail here is a LABEL in a list ("Read the trace") and the panel is a
    // teaching HEADLINE on a slide ("An agent you cannot watch is one you
    // cannot fix"). For 11-14s reading a slide beside a step list that is a
    // deliberate two-level structure. The length rule still applies to the
    // rail title, because truncation is a fact about the screen either way.
    oneNamePerStep: false,
    terms: {
      "eval case": "m8-l3-rough-then-good",
      "grader": "m8-l4-cannot-assert-equals",
      "rubric": "m8-l4-cannot-assert-equals",
      "pass rate": "m8-l5-run-the-suite",
      "wobble": "m8-l6-beat-the-noise",
      "fallback": "m8-l8-wrong-answer",
    },
  },

  // ── Shipped before these gates existed. Named debts, not silence: enrolling
  //    any of these means editing lessons that are live in production, which
  //    is real content work and belongs in its own change. ────────────────
  "coding-fundamentals":       { gates: ["format"], why: "9 Blockly lessons live in production since 2026-08" },
  "how-ai-works":              { gates: ["format"], why: "the 5 blip lessons, shipped before these gates" },
  // Module 8 (G3-5 "Hatch's Voice") L1 as a developer-only preview: new, so it
  // is held to every bar from day one.
  "simulation-previews":       { gates: ["titles", "pacing", "assessment", "vocab", "format"], oneNamePerStep: false },
  "web-builders":              { gates: ["format"], why: "planner-blocks: runtime:web, no beats surface to measure" },
  "python-studio":             { gates: ["format"], why: "comic lessons, shipped before these gates" },
  "robo-adventures":           { gates: ["format"], why: "demo showcase, 2 lessons, live" },
  "coding-taster":             { gates: ["format"], why: "single demo taster lesson" },
  "game-makers":               { gates: ["format"], why: "single demo showcase lesson" },
  "hero-arcade":               { gates: ["format"], why: "single demo showcase lesson" },
  // The maths demos are one lesson each, built to a different (board-led)
  // grammar with its own gates (check:diagrams, validate:lessons figures).
  "number-bonds":              { gates: ["format"], why: "maths demo, board-led grammar with its own gates" },
  "place-value":               { gates: ["format"], why: "maths demo, board-led grammar with its own gates" },
  "fractions":                 { gates: ["format"], why: "maths demo, board-led grammar with its own gates" },
  "fraction-operations":       { gates: ["format"], why: "maths demo, board-led grammar with its own gates" },
  "coordinate-plane":          { gates: ["format"], why: "maths demo, board-led grammar with its own gates" },
  "four-quadrant-plane":       { gates: ["format"], why: "maths demo, board-led grammar with its own gates" },
  "probability-simple-events": { gates: ["format"], why: "maths demo, board-led grammar with its own gates" },
  "linear-relationships":      { gates: ["format"], why: "maths demo, board-led grammar with its own gates" },
  "python-lab":                { gates: ["titles", "pacing", "assessment", "vocab", "format"] },
};

/**
 * ASSESSMENT DEBT, named and frozen — 2026-09-23.
 *
 * Rescoping the assessment gate onto Grades 6-8 found 13 concepts that the
 * lessons DECLARE and no question anywhere assesses. That is the design
 * review's "2 comprehension questions across 10 lessons" stated precisely, and
 * it is real: a child can finish both modules without once being asked whether
 * they followed.
 *
 * This list is a RATCHET, not an excuse. Every concept in it is already
 * unassessed today; the gate fails the moment a NEW one joins them, so the
 * debt can shrink and cannot grow. Deleting a line here is how it gets paid.
 *
 * Doodle carries none of this: it assesses 18 of 18.
 */
export const UNASSESSED_CONCEPTS = new Set([
  "temperature", "structured-outputs", "prompt-engineering",
  "function-calling", "debugging", "agentic-workflows", "safety-filters",
  "cost-per-call", "cost-optimization", "model-selection",
  "fallback-models",
]);

/**
 * OFF-SCREEN ACTIVITY CLAIMS, named and frozen — 2026-09-23.
 *
 * `handsOnOffScreen` lets a step say its work happens away from the screen:
 * interviewing the person the agent is for, watching two users finish without
 * help, taking a partner's notes. That work is real and counting it is right.
 *
 * It is also the one input to the one gate that measures something the AUTHOR
 * controls, and for one commit it was a bare boolean. A review caught what that
 * meant: the annotation was load-bearing on agent-l3 — 31% and failing without
 * it, 60% and passing with it — on the lesson a design review had already named
 * the worst-paced in the band, where the annotated step produced nothing.
 *
 * Two defences now. The claim must NAME what leaves the room (schema.ts), and
 * the set is frozen here: a new claim fails the build until it is added
 * deliberately, with a human looking at whether the step earns it. Assessment
 * debt was named and frozen while pacing debt was invisible; this closes that.
 *
 * Dropped on the audit that produced this list, because nothing left the room:
 *   m8-l1  report-back  "Answer out loud with your class, then move on"
 *   m8-l6  peer-review  "Three notes each, then move on" — spoken, none kept
 */
export const OFF_SCREEN_CLAIMS = new Set([
  "doodle-l3-tester/paper-test-partners",
  "doodle-l2-teach-it/paper-teaching-cards",
  "doodle-l5-mixed-up-tray/paper-example-detectives",
  "doodle-l4-which-way-up/paper-turning-shapes",
  "doodle-l1-name-check/paper-partners",
  "doodle-l1-meet-ai/be-the-checker",
  "doodle-l2-make-examples/paper-examples",
  "doodle-l3-how-it-answers/paper-picture-ai",
  "doodle-l4-find-where/be-the-box",
  "doodle-l5-make-better/paper-before-after",

  "agent-l3-prompt-is-code/review-it",
  "agent-l8-real-task/interview",
  "agent-l8-real-task/out-of-scope",
  "agent-l9-build/peer-review",
  "agent-l9-build/act-on-it",
  "agent-l10-handover/hands-off",
  "agent-l10-handover/hand-it-over",
  "m8-l10-ship-day/two-users",
  "m8-l10-ship-day/hand-it-over",
]);

/** Cohorts = modules, read from the catalog so a new one cannot hide. */
export function allModules() {
  const mods = JSON.parse(readFileSync(MODULES, "utf8"));
  return [
    ...mods.map((m) => ({ id: m.id, title: m.title, lessons: m.lessonIds ?? [] })),
    // Module 8 batch 8.1: developer-only simulation previews belong to no module
    // (so no catalog lists them), which would put them outside every gate. They
    // are their own cohort instead, held to ALL of them.
    { id: "simulation-previews", title: "Developer-only simulation previews", lessons: simulationPreviewLessons() },
  ];
}

/** SIMULATION_PREVIEW_LESSONS, read from client/src/lib/buddy/boards.ts. */
function simulationPreviewLessons() {
  const src = readFileSync(join(ROOT, "client", "src", "lib", "buddy", "boards.ts"), "utf8");
  const list = /SIMULATION_PREVIEW_LESSONS[^=]*=\s*new Set\(\[([^\]]*)\]/.exec(src)?.[1] ?? "";
  return [...list.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

/**
 * Fails when a module is in the catalog but in neither list. This is the check
 * that makes "lessons I did not write" a population the gates cover: a module
 * cannot ship without someone deciding, in writing, what it is held to.
 */
export function assertCoverage() {
  const missing = allModules().filter((m) => !ENROLMENT[m.id]);
  if (missing.length) {
    console.error(
      `\n✗ quality-gate coverage: ${missing.length} module(s) are in the catalog but not in ` +
      `scripts/lib/quality-cohorts.mjs:\n` +
      missing.map((m) => `    · ${m.id} (${m.lessons.length} lessons)`).join("\n") +
      `\n\n  Add each one with the gates it is held to, or with a \`why\` saying it is not.\n` +
      `  An exemption is fine. Silence is what let twenty lessons ship outside every\n` +
      `  pedagogical gate in this repo.\n`,
    );
    process.exit(1);
  }
  return true;
}

/** The cohorts enrolled for one gate, with their lessons resolved. */
export function cohortsFor(gate) {
  if (!GATES.includes(gate)) throw new Error(`unknown gate "${gate}"`);
  return allModules()
    .filter((m) => (ENROLMENT[m.id]?.gates ?? []).includes(gate))
    .map((m) => ({
      ...m,
      terms: ENROLMENT[m.id]?.terms ?? null,
      oneNamePerStep: ENROLMENT[m.id]?.oneNamePerStep === true,
    }));
}

/** Read one lesson, or null when the file is missing (a placeholder row). */
export function readLesson(id) {
  try { return JSON.parse(readFileSync(join(PROJ, `${id}.json`), "utf8")); }
  catch { return null; }
}

/** Shared reporting so four gates speak with one voice. */
export function report(name, errors, summary) {
  if (errors.length) {
    console.error(`\n✗ ${name} FAILED — ${errors.length} problem(s):`);
    for (const e of errors) console.error(`  • ${e}`);
    process.exit(1);
  }
  console.log(`✓ ${summary}`);
}
