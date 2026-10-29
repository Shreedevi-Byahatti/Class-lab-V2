/**
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/portfolio/freeze.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { countBlocks, freezeMazeRun, freezeSheet, projectSheetForPublic, stripPictographs } from "./freeze.ts";
import type { PortfolioMarker } from "./types.ts";

const robo = JSON.parse(readFileSync(new URL("../../data/projects/robo-big-day-out.json", import.meta.url), "utf8"));
const agent = JSON.parse(readFileSync(new URL("../../data/projects/agent-l10-handover.json", import.meta.url), "utf8"));
const NOW = "2026-10-29T12:00:00.000Z";
const registry = JSON.parse(readFileSync(new URL("../../data/concepts/registry.json", import.meta.url), "utf8"));
const title = (id: string): string | undefined => registry.concepts.find((c: { id: string }) => c.id === id)?.title;

// A real-shaped Blockly save: flag hat → move → repeat 3 [ if path clear [ move ] ]
const program = {
  blocks: {
    languageVersion: 0,
    blocks: [{
      type: "event_when_flag_clicked",
      next: { block: {
        type: "movement_right",
        next: { block: {
          type: "controls_repeat_ext",
          inputs: {
            TIMES: { shadow: { type: "math_number", shadow: true }, block: { type: "math_number" } },
            DO: { block: { type: "controls_if", inputs: {
              IF0: { block: { type: "sensor_path_clear" } },
              DO0: { block: { type: "movement_up" } },
            } } },
          },
        } },
      } },
    }],
  },
};

test("countBlocks counts placed blocks, loops and decisions, not hats or numbers", () => {
  assert.deepEqual(countBlocks(program), { blocks: 5, loops: 1, decisions: 1 });
  assert.equal(countBlocks(null), null);
  assert.equal(countBlocks({ legacy: "<xml/>" }), null);
});

test("Robo: solved levels only, counts only where a program was saved, never estimated", () => {
  const all = robo.tasks.map((t: { id: string }) => t.id);
  const p = freezeMazeRun(robo, robo.portfolio, all, { "big-party": program }, NOW, title);
  assert.ok(!("refused" in p));
  if ("refused" in p) return;
  assert.equal(p.kind, "maze-run");
  assert.equal(p.levels.length, 10); // the 10 maze steps; workshop and wrap are not levels
  assert.deepEqual(p.levels.at(-1), { taskId: "big-party", title: "The Big Party!", blocks: 5, loops: 1, decisions: 1 });
  assert.equal(p.levels[0].blocks, null);
  assert.deepEqual(p.steps, { done: 12, total: 12 });
  assert.equal(p.lessonTitle, "Robo's Big Day Out");
  assert.ok(p.concepts.length > 0);
  assert.ok(p.concepts.every((c) => c.title && !/\p{Extended_Pictographic}/u.test(c.id)));
});

test("Robo: refused until the last level is solved", () => {
  const p = freezeMazeRun(robo, robo.portfolio, ["wake-up"], {}, NOW, title);
  assert.ok("refused" in p && p.refused === "not_finished");
});

test("agent card: allowlisted lines in order, For hidden by rule, values capped", () => {
  const done = agent.tasks.map((t: { id: string }) => t.id);
  const wall = { "For": "my gran Asha", "Job": "Checks the weather", "Secret": "x", "Steps": "a".repeat(400) };
  const p = freezeSheet(agent, agent.portfolio, done, wall, NOW, title);
  assert.ok(!("refused" in p));
  if ("refused" in p) return;
  assert.deepEqual(p.fields.map((f) => f.label), ["For", "Job", "Steps"]);
  assert.equal(p.fields[0].hidden, "rule");
  assert.equal([...p.fields[2].value].length, 300);
  const pub = projectSheetForPublic(p, ["Job"]);
  assert.equal(pub.fields[0].value, "");
  assert.equal(pub.fields[1].value, "");
  assert.equal(pub.fields[1].hidden, "teacher");
  assert.equal(pub.fields[2].value, p.fields[2].value);
  assert.ok(!JSON.stringify(pub).includes("Asha"));
});

test("agent card: refusals the child can act on", () => {
  const done = agent.tasks.map((t: { id: string }) => t.id);
  const m = agent.portfolio as PortfolioMarker;
  assert.equal((freezeSheet(agent, m, done, null, NOW, title) as { refused: string }).refused, "no_wall_copy");
  assert.equal((freezeSheet(agent, m, done, { Nothing: "here" }, NOW, title) as { refused: string }).refused, "bad_wall_copy");
  assert.equal((freezeSheet(agent, m, ["hands-off"], {}, NOW, title) as { refused: string }).refused, "not_finished");
});

test("stripPictographs", () => {
  assert.equal(stripPictographs("🎉 The Big Party!"), "The Big Party!");
  assert.equal(stripPictographs("Ship Day 🚀"), "Ship Day");
  assert.equal(stripPictographs("Into Sparky 🐉's cave"), "Into Sparky's cave");
});
