/**
 * Learner-level milestone rules (schema.ts `milestone` + the project refine):
 * at most one per level, minimum before core, never on the last step. Uses the
 * real planner lesson as the base so the test tracks the shipped shape.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { ProjectSchema } from "./schema";

const planner = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "planner-blocks.json"), "utf8"));
const clone = () => JSON.parse(JSON.stringify(planner));
const errors = (p: unknown) => {
  const r = ProjectSchema.safeParse(p);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};
const idx = (p: { tasks: { id: string }[] }, id: string) => p.tasks.findIndex((t) => t.id === id);

test("the shipped planner earns two ranks, as titles, and is valid", () => {
  const titles = planner.tasks.filter((t: { milestone?: unknown }) => t.milestone).map((t: { milestone: { title: string } }) => t.milestone.title);
  assert.deepEqual(titles, ["Web Designer", "Web Developer"]);
  assert.deepEqual(errors(planner), []);
});

// A demo lesson runs ONE session: nothing a child reads may frame a stop as
// unfinished work or promise a later class (Hawkeye's rule: a title, not a
// progress marker).
test("rank copy never frames a stop as unfinished or promises a next class", () => {
  const banned = /milestone \d|of 3|next class|next lesson|minimum|core|part one|slow|medium|fast/i;
  for (const t of planner.tasks) {
    const m = t.milestone;
    if (!m) continue;
    for (const k of ["over", "title", "sub", "continueLabel"]) assert.ok(!banned.test(m[k] ?? ""), `${t.id}.milestone.${k}: "${m[k]}"`);
  }
  const shipped = JSON.stringify(planner.tasks.map((t: { theory?: unknown }) => t.theory));
  assert.ok(!/Milestone \d of|next class/i.test(shipped), "lesson pages mention a milestone number or a next class");
});

test("a milestone on the last step is rejected", () => {
  const p = clone();
  p.tasks[p.tasks.length - 1].milestone = { ...p.tasks[idx(p, "make-add-work")].milestone };
  delete p.tasks[idx(p, "make-add-work")].milestone;
  assert.ok(errors(p).some((m) => /LAST step/.test(m)));
});

// Scene ids are plain strings in the JSON; a typo renders nothing at all.
// Read the registry's keys from the source (importing it would pull in React).
test("every planner learning-page scene is registered", () => {
  const src = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../../components/concepts/scenes/plannerScenes.tsx"), "utf8");
  const block = src.slice(src.indexOf("export const PLANNER_SCENES"));
  const ids = planner.tasks.map((t: { theory?: { scene?: string } }) => t.theory?.scene).filter(Boolean) as string[];
  assert.ok(ids.length >= 3);
  for (const id of ids) assert.ok(block.includes(`"${id}":`), `scene "${id}" is not in PLANNER_SCENES`);
});

// The checkpoint format: chips are LabConcepts titles, so every concept id
// must exist in the registry (a missing one would print the raw id).
test("every milestone concept is a real registry concept", () => {
  const reg = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../concepts/registry.json"), "utf8"));
  const list: { id: string }[] = Array.isArray(reg) ? reg : reg.concepts ?? Object.values(reg);
  const ids = new Set(list.map((c) => c.id));
  for (const t of planner.tasks) {
    const m = t.milestone;
    if (!m) continue;
    for (const l of m.learned) assert.ok(ids.has(l.concept), `learned "${l.concept}" not in registry`);
    for (const n of m.next) if (n.concept) assert.ok(ids.has(n.concept), `next "${n.concept}" not in registry`);
  }
});

test("'You learned' must already be taught; 'Up next' must point forward", () => {
  const p = clone();
  p.tasks[idx(p, "paint-it")].milestone.learned.push({ concept: "web-storage", color: "#123456" });
  assert.ok(errors(p).some((m) => /not taught at or before/.test(m)));
  const q = clone();
  q.tasks[idx(q, "make-add-work")].milestone.next.unshift({ task: "design" });
  assert.ok(errors(q).some((m) => /must come after/.test(m)));
  const r = clone();
  r.tasks[idx(r, "make-add-work")].milestone.next[0] = { task: "crossoff-teach", concept: "web-storage" };
  assert.ok(errors(r).some((m) => /does not teach/.test(m)));
});

// The intro card prints outcomes.concepts as-is: it must be the concept NAMES
// (as their LabConcepts pages title them), one per concept the lesson teaches,
// never raw registry ids like "web-app-anatomy".
test("the intro lists every taught concept by its name, not its id", () => {
  const reg = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), "../concepts/registry.json"), "utf8"));
  const list: { id: string; title: string }[] = Array.isArray(reg) ? reg : reg.concepts ?? Object.values(reg);
  const taught = [...new Set(planner.tasks.flatMap((t: { conceptIds?: string[] }) => t.conceptIds ?? []))] as string[];
  const want = taught.map((id) => list.find((c) => c.id === id)!.title);
  assert.deepEqual(planner.outcomes.concepts, want);
  for (const c of planner.outcomes.concepts) assert.ok(!/^[a-z0-9]+(-[a-z0-9]+)+$/.test(c), `raw id in intro: ${c}`);
});
