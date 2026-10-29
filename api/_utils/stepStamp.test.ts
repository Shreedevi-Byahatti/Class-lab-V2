// Which step a saved canvas is stamped under (G1-5 stress test finding A).
import { test } from "node:test";
import assert from "node:assert/strict";
import { ownStepOf, stepToStamp } from "./stepStamp.js";

const s9 = { blocks: { languageVersion: 0, blocks: [{ type: "when_flag" }, { type: "loop" }] } };
const s8own = { blocks: { languageVersion: 0, blocks: [{ type: "when_flag" }] } };

test("per-step canvases: going BACK stamps the canvas under ITS step, never the step reached", () => {
  // tiny-l6: built on s9, arrow back to s8; the save still carries s9's canvas
  const existing = { blocks_by_task: { s8: s8own, s9 }, blocks_json: s9, current_task_id: "s9" };
  assert.equal(stepToStamp({ existing, blocks: s9, ownStep: "s9", currentTaskId: "s8" }), "s9", "s9's program stays s9's");
  // then s8's own canvas loads: it is stamped as s8's
  assert.equal(stepToStamp({ existing, blocks: s8own, ownStep: "s8", currentTaskId: "s8" }), "s8");
});

test("one shared canvas: moving to another step never overwrites that step's record", () => {
  const existing = { blocks_by_task: { s8: s8own, s9 }, blocks_json: s9, current_task_id: "s9" };
  // back to s8 carrying s9's (changed vs nothing? no: same as blocks_json) canvas
  assert.equal(stepToStamp({ existing, blocks: s9, ownStep: null, currentTaskId: "s8" }), null, "unchanged canvas, nothing stamped");
  // a changed canvas arriving with the move: s8 already has its own record, keep it
  const edited = { blocks: { languageVersion: 0, blocks: [{ type: "when_flag" }, { type: "jump" }] } };
  assert.equal(stepToStamp({ existing, blocks: edited, ownStep: null, currentTaskId: "s8" }), null, "s8's record is not overwritten by a move");
  // the child edits while staying on s9: stamped
  assert.equal(stepToStamp({ existing, blocks: edited, ownStep: null, currentTaskId: "s9" }), "s9");
  // a new step with no record yet: its first canvas is stamped
  assert.equal(stepToStamp({ existing, blocks: edited, ownStep: null, currentTaskId: "s10" }), "s10");
});

test("first save, no blocks, no step", () => {
  assert.equal(stepToStamp({ existing: null, blocks: s9, ownStep: null, currentTaskId: "s1" }), "s1");
  assert.equal(stepToStamp({ existing: null, blocks: null, ownStep: "s1", currentTaskId: "s1" }), null);
  assert.equal(stepToStamp({ existing: null, blocks: s9, ownStep: null, currentTaskId: null }), null);
});

test("the app's step name is trusted only when it is a sane string", () => {
  assert.equal(ownStepOf({ blocksTaskId: "build-form" }), "build-form");
  assert.equal(ownStepOf({ blocksTaskId: "" }), null);
  assert.equal(ownStepOf({ blocksTaskId: 7 }), null);
  assert.equal(ownStepOf({ blocksTaskId: "x".repeat(121) }), null);
  assert.equal(ownStepOf(null), null);
});
