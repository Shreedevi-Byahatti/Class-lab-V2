// The examples pass: every AI answer a slide prints is a real run, pinned next to the deck, and checked again before
// review. A pin that the engine no longer agrees with, or that became a near tie, blocks publishing (EXAMPLES-BRIEF
// rules 2 and 3). This replaces the benchmark's hand-written test files with one checked list per deck.
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { SLIDE_ID } from "./paths.mjs";
import { deckDir } from "./deck.mjs";
import { probe } from "./probe.mjs";

const pinsFile = (m, l) => join(deckDir(m, l), "examples.json");
export function readPins(moduleId, lesson) {
  const p = pinsFile(moduleId, lesson);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")).pins : [];
}
function writePins(moduleId, lesson, pins) {
  mkdirSync(deckDir(moduleId, lesson), { recursive: true });
  writeFileSync(pinsFile(moduleId, lesson), JSON.stringify({ note: "Every AI answer printed on a slide of this deck. studio_check_examples re-runs them; publishing does too.", pins }, null, 1) + "\n");
}
const same = (a, b) => a.slide === b.slide && a.drawing === b.drawing && a.transform === b.transform && a.ai === b.ai && JSON.stringify(a.rename ?? null) === JSON.stringify(b.rename ?? null);

function run(pin) {
  const r = probe({ ai: [pin.ai], drawings: [pin.drawing], transforms: [pin.transform], ...(pin.rename ? { rename: pin.rename } : {}) }).results[0];
  return r;
}

/** Probe one drawing and pin its answer to a slide. Refused when it is a near tie or not the answer you expect. */
export function pinExample(moduleId, lesson, { slide, drawing, transform = "as drawn", ai = "doodle-l1-teacher", rename, expect }) {
  if (!SLIDE_ID.test(String(slide))) throw new Error("slide: the id of the slide that prints this answer");
  if (!/^[\w-]+\/[\w-]+$/.test(String(drawing))) throw new Error("drawing: a real card, written pack/card");
  const pin = { slide, drawing, transform, ai, ...(rename ? { rename } : {}) };
  const r = run(pin);
  if (r.nearTie) return { pinned: false, why: `near tie (gap ${r.gap}, needs 0.05): a tiny change flips it. Pick another drawing.`, result: r };
  if (expect && r.says !== expect) return { pinned: false, why: `the AI says ${r.says}, not ${expect}`, result: r };
  // A taught drawing just comes back with the name it was given. That is a lesson of its own (N03: testing with its
  // own examples proves nothing), so it is allowed, but never as a "new drawing".
  const full = { ...pin, says: r.says, becauseMostLike: r.becauseMostLike, gap: r.gap, perName: r.perName, ...(r.learnedThisOne ? { taughtDrawing: true } : {}), pinnedOn: new Date().toISOString().slice(0, 10) };
  writePins(moduleId, lesson, [...readPins(moduleId, lesson).filter((p) => !same(p, pin)), full]);
  return {
    pinned: true, ...full,
    ...(r.learnedThisOne ? { warning: "the AI was taught this exact drawing: never call it a new drawing or a fair test" } : {}),
    teacherOnly: `TEACHER-ONLY: ${drawing}${transform !== "as drawn" ? ` ${transform}` : ""} says ${r.says} (via ${r.becauseMostLike}, gap ${r.gap}; pinned).`,
  };
}

/** Run every pin again. ok is false when any answer changed or became a near tie. */
export function checkExamples(moduleId, lesson) {
  const pins = readPins(moduleId, lesson);
  const problems = [];
  for (const p of pins) {
    const r = run(p);
    if (r.says !== p.says) problems.push(`${p.slide}: ${p.drawing} now says ${r.says}, the slide prints ${p.says}`);
    else if (r.nearTie) problems.push(`${p.slide}: ${p.drawing} is now a near tie (gap ${r.gap})`);
  }
  return { ok: problems.length === 0, pins: pins.length, problems };
}

/** Slides that show a real drawing (data-drawing) without a pinned answer: fine for an example card, not for an answer. */
export function unpinnedDrawings(moduleId, lesson, slides) {
  const pins = readPins(moduleId, lesson);
  const out = [];
  for (const [id, html] of slides) for (const m of html.matchAll(/data-drawing="([^"]+)"/g)) if (!pins.some((p) => p.slide === id && p.drawing === m[1])) out.push(`${id}: ${m[1]}`);
  return out;
}
