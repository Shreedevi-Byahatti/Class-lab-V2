/**
 * The maze piece's replay (mazeReplay.ts) against the lessons' own solutions:
 * each level's solution, run by the replay's copy of MazeStage's rules, must
 * reach that level's target. A replay that disagreed with the stage would
 * show a child's winning program failing on their wall.
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/portfolio/mazeReplay.test.ts
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boardOf, replayOn } from "./mazeReplay.ts";
import { freezeMazeRun } from "./freeze.ts";

const lesson = (id: string) => JSON.parse(readFileSync(new URL(`../../data/projects/${id}.json`, import.meta.url), "utf8"));
const prog = (...body: unknown[]) => {
  let next: unknown;
  for (const b of [...body].reverse()) next = { block: { ...(typeof b === "string" ? { type: b } : (b as object)), ...(next ? { next } : {}) } };
  return { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", ...(next ? { next } : {}) }] } };
};

test("every lesson solution reaches its target in the replay", () => {
  let checked = 0;
  for (const id of ["robo-junior", "robo-big-day-out", "tiny-l1-signal"]) {
    for (const t of lesson(id).tasks) {
      if (t.stageType !== "maze" || !t.solutionBlocks) continue;
      const r = replayOn(t.stageConfig, t.solutionBlocks);
      const sc = t.stageConfig;
      if (sc.movingObstacles?.length || sc.fogOfWar) { assert.equal(r, null, `${id}/${t.id}: no replay for a board it can't show`); continue; }
      if (sc.drawFree || sc.drawTarget) continue; // drawing levels: the goal is the trail, not the target
      assert.ok(r, `${id}/${t.id}: replay understood the solution`);
      assert.ok(r!.reached && !r!.crashed, `${id}/${t.id}: the solution reaches the target`);
      checked++;
    }
  }
  assert.ok(checked >= 5, `checked ${checked} levels`);
});

test("Robo's loop level: a 5-step repeat climbs to the window; a bump crashes (crashOnWall)", () => {
  const sc = lesson("robo-junior").tasks.find((t: { id: string }) => t.id === "climb-loop").stageConfig;
  const loop = (n: number) => ({ type: "controls_repeat_ext", inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: n } } }, DO: { block: { type: "movement_up" } } } });
  const r = replayOn(sc, prog(loop(5)))!;
  assert.equal(r.steps.length, 5);
  assert.ok(r.reached);
  assert.deepEqual(r.steps.at(-1), { x: 1, y: 0 });
  const over = replayOn(sc, prog(loop(7)))!;
  assert.deepEqual(over.steps.at(-1), { x: 1, y: 0, bump: true }, "past the top is a bump, not a teleport");
  assert.equal(over.steps.length, 6, "the first bump ends the run on a crashOnWall level");
  assert.ok(over.crashed && !over.reached, "a crash is a lost run");
  const passing = replayOn(sc, prog(loop(5), "movement_down"))!;
  assert.ok(!passing.reached, "runToEnd: walking off the target after reaching it is not a win");
});

test("never a guess: an unknown block, no flag hat, or an empty program is no replay", () => {
  const sc = lesson("robo-junior").tasks.find((t: { id: string }) => t.id === "wake-up").stageConfig;
  assert.equal(replayOn(sc, prog("movement_up", "some_new_block")), null);
  assert.equal(replayOn(sc, { blocks: { blocks: [{ type: "movement_up" }] } }), null);
  assert.equal(replayOn(sc, prog()), null);
  assert.equal(replayOn(sc, null), null);
});

test("the board: real art paths only, cells inside the grid", () => {
  const b = boardOf(lesson("robo-junior").tasks.find((t: { id: string }) => t.id === "climb-loop").stageConfig)!;
  assert.equal(b.art.robotSheet, "/robo/jr2/robot-sheet.webp");
  assert.ok(b.walls.length > 0 && b.walls.every((w) => w.x < b.cols && w.y < b.rows));
  assert.equal(boardOf({ gridSize: { cols: 3, rows: 3 }, startPos: { x: 1, y: 1 }, targetPos: { x: 2, y: 2 }, assets: { floor: "javascript:alert(1)" } })!.art.floor, null);
  assert.equal(boardOf({ gridSize: { cols: 99, rows: 3 } }), null);
});

test("QA3-01: a saved program that doesn't reach the goal is not the solving one", () => {
  const junior = lesson("robo-junior");
  const all = junior.tasks.map((t: { id: string }) => t.id);
  // Solved Level 1 with one Up, then re-ran it with two: the last canvas overshoots.
  const p = freezeMazeRun(junior, junior.portfolio, all, { "wake-up": prog("movement_up", "movement_up") }, "2026-10-29T12:00:00.000Z", () => undefined);
  if ("refused" in p) throw new Error(p.message);
  const l1 = p.levels[0];
  assert.equal(l1.blocks, null, "no counts from a program that didn't solve it");
  assert.equal(l1.replay, null, "no replay: the card shows the board still");
  assert.ok(l1.board, "the board is still shown");
  const ok1 = freezeMazeRun(junior, junior.portfolio, all, { "wake-up": prog("movement_up") }, "2026-10-29T12:00:00.000Z", () => undefined);
  if ("refused" in ok1) throw new Error(ok1.message);
  assert.equal(ok1.levels[0].blocks, 1);
  assert.ok(ok1.levels[0].replay?.reached);
});

test("solve-time contract: the program that won beats a wrong later edit", () => {
  const junior = lesson("robo-junior");
  const all = junior.tasks.map((t: { id: string }) => t.id);
  const NOW = "2026-10-29T12:00:00.000Z";
  const freeze = (programs: Record<string, unknown>, solved: Record<string, unknown>) => {
    const p = freezeMazeRun(junior, junior.portfolio, all, programs, NOW, () => undefined, solved);
    if ("refused" in p) throw new Error(p.message);
    return p.levels[0];
  };
  const one = prog("movement_up"), two = prog("movement_up", "movement_up");
  // Solved with one Up (stamped on the win), then the canvas was edited to two.
  const l = freeze({ "wake-up": two }, { "wake-up": one });
  assert.equal(l.blocks, 1, "the solving program's count");
  assert.ok(l.replay?.reached && l.replay.steps.length === 1, "the wall replays the actual solve");
  // No stamp: the canvas counts only if it really solves.
  assert.equal(freeze({ "wake-up": one }, {}).blocks, 1);
  assert.equal(freeze({ "wake-up": two }, {}).replay, null);
  // A stamp that no longer reaches the goal (the level changed) falls back to a
  // canvas that does, else to the Solved still.
  assert.equal(freeze({ "wake-up": one }, { "wake-up": two }).blocks, 1);
  const neither = freeze({ "wake-up": two }, { "wake-up": two });
  assert.equal(neither.blocks, null);
  assert.ok(neither.board && neither.replay === null);
});
