// Unit tests for the What's New tracking request-shape + event mapping.
// The repo has no test framework wired, so this uses Node's built-in runner.
// Run:  pnpm -F @class-lab/api test   (node --import tsx --test)
//
// SCOPE: this covers the pure validation/mapping (whatsnew.logic.ts) only.
// It does NOT exercise the Supabase write — there is no staging DB (CLAUDE.md),
// so the DB path is verified by the adversarial critic pass + code review.
import { test } from "node:test";
import assert from "node:assert/strict";
import { TrackBody, MILESTONE_COL } from "./whatsnew.logic.js";

test("TrackBody accepts every valid event with a kebab slug", () => {
  for (const event of ["open", "ack", "open_lesson"] as const) {
    const r = TrackBody.parse({ slug: "world-cup-shootout", event });
    assert.equal(r.event, event);
    assert.equal(r.slug, "world-cup-shootout");
  }
});

test("TrackBody rejects an unknown event (silent-wrong-write trap)", () => {
  assert.throws(() => TrackBody.parse({ slug: "world-cup-shootout", event: "delete" }));
  assert.throws(() => TrackBody.parse({ slug: "world-cup-shootout", event: "" }));
});

test("TrackBody rejects an empty or malformed slug", () => {
  assert.throws(() => TrackBody.parse({ slug: "", event: "open" }));
  assert.throws(() => TrackBody.parse({ slug: "Bad Slug!", event: "open" }));
  assert.throws(() => TrackBody.parse({ slug: "a".repeat(81), event: "open" }));
});

test("MILESTONE_COL maps each event to the correct column", () => {
  assert.equal(MILESTONE_COL.open, null); // open only ensures the row exists
  assert.equal(MILESTONE_COL.ack, "acked_at");
  assert.equal(MILESTONE_COL.open_lesson, "opened_lesson_at");
});
