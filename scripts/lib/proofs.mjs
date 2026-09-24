/**
 * PROOFS — the programs that prove a code step checks the IDEA, not the output.
 *
 * Every code step already carries a forcing pair: its starter must fail and its
 * intended solution must pass. That pair held for every step in both G6-8
 * modules while a played QA pass found 16 of 18 Module 8 gates accepting a
 * program that does not do what the step teaches, and 8 steps REJECTING correct
 * work because the gate wanted a word the instructions never asked for. A
 * starter and a model answer are the two programs least likely to find either.
 *
 * So each step also carries, beside its lesson:
 *
 *   mustFail   cheap non-answers a real child might try — `print("PASS RATE:
 *              100%")`, an undo() that does nothing, ten empty cases. Each must
 *              RUN (a crash tests nothing) and must be REFUSED.
 *   mustPass   correct programs written differently from the model answer —
 *              what a child writes by following the instruction exactly. Each
 *              must be ACCEPTED.
 *
 * Plus one probe every step gets for free, derived from its own rule: the
 * STARTER with the literals the grader's failure message names printed on the
 * end. The grader tells a child "your output is missing: KEEPING:", so the most
 * plausible shortcut in the building is typing print("KEEPING:"). If that
 * passes, the gate is defeated by its own error message.
 *
 * KNOWN GAPS. A program that misbehaves today is marked `knownGap` with the
 * reason, instead of being deleted or left failing the run. It is a ratchet, the
 * same idiom as UNASSESSED_CONCEPTS: the gap is named and visible in every run,
 * a NEW misbehaviour fails, and a gap that has been FIXED fails too ("remove the
 * knownGap flag"), so the list cannot quietly rot into an exemption. Each content
 * fix is therefore proven twice: by a program that misbehaved before it, and by
 * the flag the harness forces you to remove after it.
 *
 * Files live at client/src/data/projects/proofs/<lesson-id>.json — beside the
 * lessons, and never bundled: the client imports `projects/${id}.json`, which
 * Vite resolves one directory deep.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..", "..");
export const PROJ = join(ROOT, "client", "src", "data", "projects");
export const PROOFS_DIR = join(PROJ, "proofs");

/** Lessons whose code steps run through the agent runtime and so are proven by
 *  scripts/eval-agent.mjs. ONE definition, used by the runner AND the coverage
 *  gate, so they cannot drift apart. The coverage gate also refuses a cassette
 *  step in any lesson this misses, so a new module cannot slip past both. */
export const PROOF_LESSON = /^(?:agent|m8)-l\d+/;

/** A code step: it has code to start from and a rule to grade it by. */
export const isCodeStep = (t) => t && t.starterCode !== undefined && typeof t.validator === "string" && t.validator.trim() !== "";

/** A declared run-as-is step: its starter IS the solution (M7 L1's first call). */
export const isRunAsIs = (t) =>
  isCodeStep(t) && typeof t.intendedSolution === "string" && t.starterCode.trim() === t.intendedSolution.trim();

export function readProofs(lessonId) {
  const p = join(PROOFS_DIR, `${lessonId}.json`);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8"));
}

export function allProofFiles() {
  if (!existsSync(PROOFS_DIR)) return [];
  return readdirSync(PROOFS_DIR).filter((f) => f.endsWith(".json")).sort();
}

export function readLesson(id) {
  const p = join(PROJ, `${id}.json`);
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8"));
}

export function allLessonIds() {
  return readdirSync(PROJ)
    .filter((f) => f.endsWith(".json") && f !== "index.json")
    .map((f) => f.replace(/\.json$/, ""))
    .sort();
}
