/**
 * Planner reload bug (QA, 2026-10-29): a student on Planner step 5 reloads and
 * the block canvas comes back with only the three empty file hats, so Check
 * says "Missing: add-a-task form", although the child's blocks are saved on
 * the server for that step.
 *
 * ProjectWorkspacePage calls ensureProject() before loadProject(). On a browser
 * with no local copy of the lesson, ensureProject() seeds newProject(), whose
 * `appLabProjects` is `{}` (store.ts newProject). loadProject() then merged
 * `local?.appLabProjects ?? serverState.appLabProjects`: `{}` is not nullish,
 * so the empty placeholder beat the server's saved blocks, and WebBlockLab
 * mounted with no `initialBlocks` and fell back to the 3-hat seed.
 *
 * Pure, so it runs headless under `node --import tsx --test`. Excluded from the
 * client tsconfig (see client/tsconfig.json) so it never enters the app build.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergeAppLabProjects, serverAheadSteps, type AppLabMap } from "./appLabMerge";

const P = "planner-blocks";
const childBlocks = { blocks: { languageVersion: 0, blocks: [{ type: "web_page", id: "page" }, { type: "web_form", id: "add-form" }] } };
const serverRow = (): AppLabMap => ({ [P]: { blocks: childBlocks, lastSaved: 1 } });

test("reload on a browser with no local copy: the server's saved blocks reach the canvas", () => {
  // newProject()'s placeholder, exactly what ensureProject() leaves behind.
  const local: AppLabMap = {};
  const merged = mergeAppLabProjects(local, serverRow());
  assert.deepEqual(merged[P]?.blocks, childBlocks);
});

test("a local entry with no blocks yet does not hide the server's blocks", () => {
  // e.g. a pet pick or other App Lab field written before the load settled.
  const local: AppLabMap = { [P]: { petSpriteUrl: "/pets/cat.png", lastSaved: 0 } };
  const merged = mergeAppLabProjects(local, serverRow());
  assert.deepEqual(merged[P]?.blocks, childBlocks);
  assert.equal(merged[P]?.petSpriteUrl, "/pets/cat.png", "local fields are kept");
});

test("local blocks still win over the server copy (an in-flight edit is never clobbered)", () => {
  const mine = { blocks: { languageVersion: 0, blocks: [{ type: "web_page", id: "newer" }] } };
  const merged = mergeAppLabProjects({ [P]: { blocks: mine, lastSaved: 9 } }, serverRow());
  assert.deepEqual(merged[P]?.blocks, mine);
});

test("per-step snapshots key-merge, local wins per step", () => {
  const local: AppLabMap = { [P]: { blocks: "L", blocksByTask: { "build-list": "L5" } } };
  const server: AppLabMap = { [P]: { blocks: "S", blocksByTask: { "build-form": "S4", "build-list": "S5" } } };
  const merged = mergeAppLabProjects(local, server);
  assert.deepEqual(merged[P]?.blocksByTask, { "build-form": "S4", "build-list": "L5" });
});

test("other projects' entries from either side are kept", () => {
  const merged = mergeAppLabProjects({ other: { blocks: "o" } }, serverRow());
  assert.deepEqual(Object.keys(merged).sort(), ["other", P].sort());
});

test("a reset project stays reset: server {} + local {} = {}", () => {
  // resetProject() flushes the fresh row at once and the server stores the
  // blob whole, so after a reset both sides are empty and nothing comes back.
  assert.deepEqual(mergeAppLabProjects({}, {}), {});
  assert.deepEqual(mergeAppLabProjects(undefined, undefined), {});
});

test("a stale local copy does not put an empty canvas over a level the server has as solved (QA1-02)", () => {
  // The browser's backup was written before the loop level was solved; the
  // server has the solve and the winning program.
  const R = "robo-junior";
  const hat = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked" }] } };
  const loop = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", next: { block: { type: "controls_repeat" } } }] } };
  const up = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", next: { block: { type: "movement_up" } } }] } };
  const edited = { blocks: { languageVersion: 0, blocks: [{ type: "event_when_flag_clicked", next: { block: { type: "movement_left" } } }] } };
  const local: AppLabMap = { [R]: { blocks: hat, blocksByTask: { "wake-up": edited, "climb-loop": hat } } };
  const server: AppLabMap = { [R]: { blocks: loop, blocksByTask: { "wake-up": up, "climb-loop": loop } } };
  const ahead = serverAheadSteps(["wake-up"], ["wake-up", "climb-loop"]);
  assert.deepEqual([...ahead], ["climb-loop"]);
  const merged = mergeAppLabProjects(local, server, ahead);
  assert.deepEqual(merged[R]?.blocksByTask?.["climb-loop"], loop, "the server's solved program wins");
  assert.deepEqual(merged[R]?.blocksByTask?.["wake-up"], edited, "local still wins where it is not provably older");
  // Without the hint the old behaviour stands (local wins everywhere).
  assert.deepEqual(mergeAppLabProjects(local, server)[R]?.blocksByTask?.["climb-loop"], hat);
});

test("solvedByTask (the program that WON each step) merges step by step, like blocksByTask", () => {
  const R = "robo-junior";
  // Level 1 won on this iPad, the loop level won on another one and only the
  // server has it. A whole-map overwrite would drop the loop level's stamp on
  // this browser's next save.
  const local: AppLabMap = { [R]: { blocks: "L", solvedByTask: { "wake-up": "up-x1" } } };
  const server: AppLabMap = { [R]: { blocks: "S", solvedByTask: { "wake-up": "old-win", "climb-loop": "loop-win" } } };
  const merged = mergeAppLabProjects(local, server);
  assert.deepEqual(merged[R]?.solvedByTask, { "wake-up": "up-x1", "climb-loop": "loop-win" });
  // A local entry with no stamps at all keeps the server's.
  assert.deepEqual(mergeAppLabProjects({ [R]: { blocks: "L" } }, server)[R]?.solvedByTask, server[R].solvedByTask);
  // No stamps on either side: the field stays absent.
  assert.equal(mergeAppLabProjects({ [R]: { blocks: "L" } }, { [R]: { blocks: "S" } })[R]?.solvedByTask, undefined);
});

test("starsByTask (mastery stars per won step) merges step by step, best run from either side", () => {
  const R = "tiny-l1-signal";
  // This iPad won jump-over with 2 stars; another device later won it with 3
  // and also won big-crossing. Both survive, each at its best.
  const local: AppLabMap = { [R]: { blocks: "L", starsByTask: { "jump-over": 2, "draw-a-line": 3 } } };
  const server: AppLabMap = { [R]: { blocks: "S", starsByTask: { "jump-over": 3, "big-crossing": 3 } } };
  assert.deepEqual(mergeAppLabProjects(local, server)[R]?.starsByTask, { "jump-over": 3, "big-crossing": 3, "draw-a-line": 3 });
  // The higher local value wins over a lower server one: stars never go down.
  assert.deepEqual(
    mergeAppLabProjects({ [R]: { starsByTask: { "jump-over": 3 } } }, { [R]: { starsByTask: { "jump-over": 2 } } })[R]?.starsByTask,
    { "jump-over": 3 },
  );
  // Even for a step the server is ahead on (serverAheadSteps), the best run is kept.
  assert.deepEqual(
    mergeAppLabProjects({ [R]: { starsByTask: { "jump-over": 3 } } }, { [R]: { starsByTask: { "jump-over": 2 } } }, new Set(["jump-over"]))[R]
      ?.starsByTask,
    { "jump-over": 3 },
  );
  // A local entry with no stars keeps the server's; none on either side: absent.
  assert.deepEqual(mergeAppLabProjects({ [R]: { blocks: "L" } }, server)[R]?.starsByTask, server[R].starsByTask);
  assert.equal(mergeAppLabProjects({ [R]: { blocks: "L" } }, { [R]: { blocks: "S" } })[R]?.starsByTask, undefined);
});
