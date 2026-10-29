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
import { mergeAppLabProjects, type AppLabMap } from "./appLabMerge";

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
