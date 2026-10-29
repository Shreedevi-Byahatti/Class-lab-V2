// The teacher's preview must never be blank (docs/teacher-preview/PLAN.md). When a
// step has no saved work to draw, the panel shows the step's own words; this
// proves every step of every lesson HAS words to show, and a kind label.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { lookingAtOf, stepKind } from "./PeekWorkViews.tsx";

const dir = join(dirname(fileURLToPath(import.meta.url)), "../../data/projects");
const lessons = readdirSync(dir)
  .filter((f) => f.endsWith(".json") && f !== "index.json")
  .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")) as { id: string; sidebarMode?: string; tasks?: Record<string, any>[] });

test("every step of every lesson has words for the teacher's fallback view", () => {
  const empty: string[] = [];
  let steps = 0;
  for (const l of lessons) {
    for (const t of l.tasks ?? []) {
      steps += 1;
      const look = lookingAtOf(t);
      const heading = look?.heading ?? t.title;
      const body = look?.text ?? (typeof t.instructions === "string" ? t.instructions : undefined);
      if (!heading?.trim() || !body?.trim()) empty.push(`${l.id}/${t.id}`);
    }
  }
  assert.ok(steps > 500, `read ${steps} steps`);
  assert.deepEqual(empty, [], `steps with nothing to show: ${empty.join(", ")}`);
});

test("every step gets a plain kind label, never empty", () => {
  for (const l of lessons) {
    for (const t of l.tasks ?? []) {
      const kind = stepKind({ id: t.id, title: t.title, stepType: t.stepType, stageType: t.stageType }, {
        codeLab: l.sidebarMode === "codeLab",
        hasBlocks: false,
        quiz: t.stepType === "checkpoint",
      });
      assert.ok(kind.trim().length > 0, `${l.id}/${t.id}`);
    }
  }
});

test("the fallback reads both lesson shapes: theory title/body, and a first beat", () => {
  assert.deepEqual(lookingAtOf({ theory: { title: "Every **hero**", body: "A  pipeline" } }), { heading: "Every hero", text: "A pipeline" });
  assert.deepEqual(lookingAtOf({ theory: { beats: [{ explainer: { term: "Make a variable", text: "A **box**" } }] } }), { heading: "Make a variable", text: "A box" });
  assert.equal(lookingAtOf({}), undefined);
});

test("the step's first words and its task are shown once when they say the same thing", async () => {
  const { sameWords } = await import("./PeekWorkViews.tsx");
  assert.equal(sameWords("Sort the Lab queue: name each card.", "**Sort the Lab queue**: name each card!"), true);
  assert.equal(sameWords("A variable is a box you name.", "Make one named power, then shoot."), false);
  assert.equal(sameWords(undefined, "x"), false);
});
