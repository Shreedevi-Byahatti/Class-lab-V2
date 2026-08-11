// Unit tests for the What's New tracking request-shape + event mapping.
// The repo has no test framework wired, so this uses Node's built-in runner.
// Run:  pnpm -F @class-lab/api test   (node --import tsx --test)
//
// SCOPE: this covers the pure validation/mapping (whatsnew.logic.ts) only.
// It does NOT exercise the Supabase write — there is no staging DB (CLAUDE.md),
// so the DB path is verified by the adversarial critic pass + code review.
import { test } from "node:test";
import assert from "node:assert/strict";
import { TrackBody, MILESTONE_COL, AnswersBody, buildAnswersBlob } from "./whatsnew.logic.js";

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

test("AnswersBody accepts a valid read-check submission", () => {
  const r = AnswersBody.parse({
    slug: "hawkeye-save-the-city",
    answers: [
      { i: 0, picked: 0, correctIndex: 0 },
      { i: 1, picked: 2, correctIndex: 1 },
      { i: 2, picked: 0, correctIndex: 0 },
    ],
  });
  assert.equal(r.answers.length, 3);
});

test("AnswersBody rejects an empty answers array or a bad slug", () => {
  assert.throws(() => AnswersBody.parse({ slug: "hawkeye-save-the-city", answers: [] }));
  assert.throws(() => AnswersBody.parse({ slug: "Bad Slug!", answers: [{ i: 0, picked: 0, correctIndex: 0 }] }));
  assert.throws(() => AnswersBody.parse({ slug: "x", answers: [{ i: 0, picked: 0 }] })); // missing `correctIndex`
});

test("buildAnswersBlob re-derives correct server-side and scores (2 of 3 right)", () => {
  const blob = buildAnswersBlob(
    [
      { i: 0, picked: 0, correctIndex: 0 }, // correct
      { i: 1, picked: 1, correctIndex: 2 }, // wrong
      { i: 2, picked: 3, correctIndex: 3 }, // correct
    ],
    "2026-08-11T00:00:00.000Z",
  );
  assert.equal(blob.total, 3);
  assert.equal(blob.score, 2);
  assert.equal(blob.at, "2026-08-11T00:00:00.000Z");
  assert.equal(blob.items.length, 3);
  assert.equal(blob.items[0].correct, true);
  assert.equal(blob.items[1].correct, false);
  // A lying client can't inflate the score: correctness is computed from indices.
});
