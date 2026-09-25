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

test("the shipped planner declares Minimum then Core and is valid", () => {
  const levels = planner.tasks.filter((t: { milestone?: unknown }) => t.milestone).map((t: { milestone: { level: string } }) => t.milestone.level);
  assert.deepEqual(levels, ["minimum", "core"]);
  assert.deepEqual(errors(planner), []);
});

test("a milestone on the last step is rejected", () => {
  const p = clone();
  p.tasks[p.tasks.length - 1].milestone = { ...p.tasks[idx(p, "make-add-work")].milestone };
  delete p.tasks[idx(p, "make-add-work")].milestone;
  assert.ok(errors(p).some((m) => /LAST step/.test(m)));
});

test("two milestones of one level are rejected", () => {
  const p = clone();
  p.tasks[idx(p, "make-add-work")].milestone.level = "minimum";
  assert.ok(errors(p).some((m) => /second "minimum"/.test(m)));
});

test("core before minimum is rejected", () => {
  const p = clone();
  p.tasks[idx(p, "paint-it")].milestone.level = "core";
  p.tasks[idx(p, "make-add-work")].milestone.level = "minimum";
  assert.ok(errors(p).some((m) => /must come before/.test(m)));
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
